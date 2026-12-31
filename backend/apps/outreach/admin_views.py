import logging

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event
from apps.outreach.models import (
    SpeakerApplication,
    SpeakerApplicationStatus,
    SponsorInquiry,
    SponsorInquiryStatus,
    TicketWaitlist,
    TicketWaitlistStatus,
)
from apps.outreach.serializers import (
    SpeakerApplicationAdminSerializer,
    SponsorInquiryAdminSerializer,
    TicketWaitlistAdminSerializer,
)
from apps.outreach.services import rsvp
from apps.outreach.services.event_text import event_when
from apps.outreach.services.import_list import import_waitlist
from apps.outreach.services.speaker_sync import sync_featured_speaker_from_application
from common.admin_roles import PERM_SUBMISSIONS_MANAGE
from common.admin_lists import paginated, searched, status_filter
from common.csv_export import csv_response, requested_status
from common.phone import spreadsheet_phone
from common.email_service import send_templated_email
from common.permissions import HasAdminPermission


logger = logging.getLogger('ummah_tech_fest')

# Shared by each list and its download, so the file holds what the screen shows.
SPONSOR_SEARCH = ('full_name', 'company_name', 'email')
SPEAKER_SEARCH = ('full_name', 'email', 'organization', 'session_title')
WAITLIST_SEARCH = ('full_name', 'email', 'organisation', 'phone')


class AdminSponsorInquiryListView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        qs = SponsorInquiry.objects.all().order_by('-created_at', 'id')
        chosen = status_filter(request, SponsorInquiryStatus.choices)
        if chosen:
            qs = qs.filter(status=chosen)
        return paginated(
            request, qs, lambda rows: SponsorInquiryAdminSerializer(rows, many=True).data,
            SPONSOR_SEARCH,
        )


class AdminSponsorInquiryExportView(APIView):
    """A contact sheet: no free-text requirements."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        chosen = requested_status(request, SponsorInquiryStatus.choices, 'all')
        qs = SponsorInquiry.objects.all().order_by('created_at', 'id')
        if chosen != 'all':
            qs = qs.filter(status=chosen)
        qs = searched(request, qs, SPONSOR_SEARCH)
        logger.info('export kind=sponsors status=%s rows=%s user_id=%s', chosen, qs.count(), request.user.id)
        return csv_response(
            f'sponsor-inquiries-{chosen}-{timezone.localdate()}.csv',
            ['Name', 'Company', 'Email', 'Phone', 'Tier', 'Status', 'Submitted'],
            (
                [i.full_name, i.company_name, i.email, spreadsheet_phone(i.phone), i.get_tier_interest_display(),
                 i.get_status_display(), timezone.localdate(i.created_at)]
                for i in qs
            ),
        )


class AdminSponsorInquiryDetailView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def patch(self, request, inquiry_id):
        inquiry = get_object_or_404(SponsorInquiry, id=inquiry_id)
        old_status = inquiry.status
        serializer = SponsorInquiryAdminSerializer(inquiry, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        inquiry = serializer.save()

        if inquiry.status != old_status:
            send_templated_email(
                'submission_status_updated',
                inquiry.email,
                {
                    'name': inquiry.full_name,
                    'submission_type': 'Sponsorship Inquiry',
                    'status_label': inquiry.get_status_display(),
                    'message': request.data.get('status_note'),
                },
            )
        return Response({'data': SponsorInquiryAdminSerializer(inquiry).data})


class AdminSpeakerApplicationListView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        qs = SpeakerApplication.objects.select_related('profile_image_asset').order_by('-created_at', 'id')
        chosen = status_filter(request, SpeakerApplicationStatus.choices)
        if chosen:
            qs = qs.filter(status=chosen)
        return paginated(
            request, qs,
            lambda rows: SpeakerApplicationAdminSerializer(rows, many=True, context={'request': request}).data,
            SPEAKER_SEARCH,
        )


class AdminSpeakerApplicationExportView(APIView):
    """A contact sheet to share with organisers: no bio, abstract, CV or photo. Accepted by default."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        chosen = requested_status(request, SpeakerApplicationStatus.choices, SpeakerApplicationStatus.ACCEPTED)
        qs = SpeakerApplication.objects.order_by('full_name')
        if chosen != 'all':
            qs = qs.filter(status=chosen)
        qs = searched(request, qs, SPEAKER_SEARCH)
        logger.info('export kind=speakers status=%s rows=%s user_id=%s', chosen, qs.count(), request.user.id)
        return csv_response(
            f'speakers-{chosen}-{timezone.localdate()}.csv',
            ['Name', 'Email', 'Title', 'Organisation', 'Session', 'Track', 'Format', 'Status'],
            (
                [a.full_name, a.email, a.professional_title, a.organization, a.session_title,
                 a.get_track_display(), a.get_session_format_display(), a.get_status_display()]
                for a in qs
            ),
        )


class AdminSpeakerApplicationDetailView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request, application_id):
        application = get_object_or_404(
            SpeakerApplication.objects.select_related('profile_image_asset'),
            id=application_id,
        )
        return Response({
            'data': SpeakerApplicationAdminSerializer(application, context={'request': request}).data,
        })

    def patch(self, request, application_id):
        application = get_object_or_404(
            SpeakerApplication.objects.select_related('profile_image_asset'),
            id=application_id,
        )
        old_status = application.status
        serializer = SpeakerApplicationAdminSerializer(
            application, data=request.data, partial=True, context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        application = serializer.save()
        sync_featured_speaker_from_application(application)

        if application.status != old_status:
            send_templated_email(
                'submission_status_updated',
                application.email,
                {
                    'name': application.full_name,
                    'submission_type': 'Speaker Application',
                    'status_label': application.get_status_display(),
                    'message': request.data.get('status_note'),
                },
            )
        return Response({
            'data': SpeakerApplicationAdminSerializer(application, context={'request': request}).data,
        })


class AdminTicketWaitlistListView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        qs = TicketWaitlist.objects.select_related('event').order_by('-created_at', 'id')
        event_slug = request.query_params.get('event')
        if event_slug:
            event = Event.objects.filter(slug=event_slug).first()
            if event is None:
                raise ValidationError({'event': ['This event was not found.']})
            qs = qs.filter(event=event)
        chosen = status_filter(request, TicketWaitlistStatus.choices)
        if chosen:
            qs = qs.filter(status=chosen)
        hidden = status_filter(request, TicketWaitlistStatus.choices, 'exclude_status')
        if hidden:
            qs = qs.exclude(status=hidden)
        return paginated(
            request, qs, lambda rows: TicketWaitlistAdminSerializer(rows, many=True).data,
            WAITLIST_SEARCH,
        )


class AdminTicketWaitlistExportView(APIView):
    """One event's waitlist. Confirmed attendees have their own download."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        slug = request.query_params.get('event')
        events = Event.objects.order_by('created_at', 'id')
        event = events.filter(slug=slug).first() if slug else events.first()
        if event is None:
            raise ValidationError({'event': ['This event was not found.']})
        qs = TicketWaitlist.objects.filter(event=event).order_by('created_at', 'id')
        chosen = status_filter(request, TicketWaitlistStatus.choices)
        if chosen:
            qs = qs.filter(status=chosen)
        hidden = status_filter(request, TicketWaitlistStatus.choices, 'exclude_status')
        if hidden:
            qs = qs.exclude(status=hidden)
        qs = searched(request, qs, WAITLIST_SEARCH)
        logger.info(
            'export kind=waitlist event=%s status=%s rows=%s user_id=%s',
            event.slug, chosen or 'all', qs.count(), request.user.id,
        )
        return csv_response(
            f'waitlist-{event.slug}-{chosen or "all"}-{timezone.localdate()}.csv',
            ['Name', 'Email', 'Phone', 'Attendee', 'Attending', 'Organisation', 'Status', 'Submitted', 'Reply'],
            (
                [w.full_name, w.email, spreadsheet_phone(w.phone), w.get_attendee_type_display(), w.get_attendance_mode_display(),
                 w.organisation, w.get_status_display(), timezone.localdate(w.created_at),
                 w.get_rsvp_response_display() or ('Awaiting reply' if w.invited_at else 'Not asked')]
                for w in qs
            ),
        )


class AdminTicketWaitlistInviteView(APIView):
    """Emails people on one event's waitlist to ask whether they are coming.

    Body: event (web address), kind ("invite" or "reminder"), dry_run. A dry run sends nothing and says
    how many would be emailed."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def post(self, request):
        event = Event.objects.filter(slug=str(request.data.get('event', ''))).first()
        if event is None:
            raise ValidationError({'event': ['This event was not found.']})
        kind = request.data.get('kind', rsvp.INVITE)
        if kind not in (rsvp.INVITE, rsvp.REMINDER):
            raise ValidationError({'kind': ['Choose "invite" or "reminder".']})
        if rsvp.event_is_over(event):
            raise ValidationError({'event': ['This event is over, so no emails can be sent.']})
        result = rsvp.plan(event, kind)
        # Anything but a clear "false" is a preview: emails go out only when asked for outright.
        if request.data.get('dry_run', True) is not False:
            return Response({'data': {**result, 'sent': 0}})
        sent = rsvp.send_requests(event, kind)
        logger.info('rsvp_requests_sent event=%s kind=%s count=%s user_id=%s', event.slug, kind, sent, request.user.id)
        return Response({'data': {**result, 'sent': sent}})


class AdminTicketWaitlistImportView(APIView):
    """Adds people from a CSV to one event's waitlist. A dry run (the default) only reports."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE
    parser_classes = [MultiPartParser]

    def post(self, request):
        event = Event.objects.filter(slug=str(request.data.get('event', ''))).first()
        if event is None:
            raise ValidationError({'event': ['This event was not found.']})
        dry_run = request.data.get('dry_run', 'true') != 'false'
        result = import_waitlist(event, request.FILES.get('file'), dry_run=dry_run)
        if not dry_run:
            logger.info('waitlist_imported event=%s count=%s user_id=%s', event.slug, result['imported'], request.user.id)
        return Response({'data': result})


class AdminTicketWaitlistDetailView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def patch(self, request, entry_id):
        entry = get_object_or_404(TicketWaitlist.objects.select_related('event'), id=entry_id)
        old_status = entry.status
        serializer = TicketWaitlistAdminSerializer(entry, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        entry = serializer.save()
        now_confirmed = entry.status == TicketWaitlistStatus.CONFIRMED
        was_confirmed = old_status == TicketWaitlistStatus.CONFIRMED

        if now_confirmed and not was_confirmed:
            # Who and when come from the request, never from the body.
            entry.confirmed_at = timezone.now()
            entry.confirmed_by = request.user
            entry.save(update_fields=['confirmed_at', 'confirmed_by', 'updated_at'])
            logger.info('waitlist_confirmed event=%s user_id=%s', entry.event.slug, request.user.id)
        elif was_confirmed and not now_confirmed:
            entry.confirmed_at = None
            entry.confirmed_by = None
            entry.save(update_fields=['confirmed_at', 'confirmed_by', 'updated_at'])

        if entry.status != old_status:
            send_templated_email(
                'submission_status_updated',
                entry.email,
                {
                    'name': entry.full_name,
                    'submission_type': 'Event Ticket' if now_confirmed else 'Ticket Waitlist Request',
                    'status_label': entry.get_status_display(),
                    'message': request.data.get('status_note'),
                    'event_name': entry.event.name,
                    'event_when': event_when(entry.event),
                },
            )
        meta = {}
        if now_confirmed and not was_confirmed:
            capacity = entry.event.capacity
            confirmed = TicketWaitlist.objects.filter(event=entry.event, status=TicketWaitlistStatus.CONFIRMED).count()
            # A guide, not a limit: staff are told, and the person is still confirmed.
            meta = {'over_capacity': bool(capacity and confirmed > capacity), 'confirmed': confirmed, 'capacity': capacity}
        return Response({'data': TicketWaitlistAdminSerializer(entry).data, 'meta': meta})
