import logging

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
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
from apps.outreach.services.speaker_sync import sync_featured_speaker_from_application
from common.admin_roles import PERM_SUBMISSIONS_MANAGE
from common.admin_lists import paginated, status_filter
from common.csv_export import csv_response, requested_status
from common.email_service import send_templated_email
from common.permissions import HasAdminPermission


logger = logging.getLogger('ummah_tech_fest')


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
            ('full_name', 'company_name', 'email'),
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
            ('full_name', 'email', 'organization', 'session_title'),
        )


class AdminSpeakerApplicationExportView(APIView):
    """A contact sheet to share with organisers: no bio, abstract, CV or photo. Accepted by default."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE

    def get(self, request):
        chosen = requested_status(request, SpeakerApplicationStatus.choices, SpeakerApplicationStatus.ACCEPTED)
        qs = SpeakerApplication.objects.filter(status=chosen).order_by('full_name')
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
            ('full_name', 'email', 'organisation', 'phone'),
        )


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
                    'event_when': _event_when(entry.event),
                },
            )
        meta = {}
        if now_confirmed and not was_confirmed:
            capacity = entry.event.capacity
            confirmed = TicketWaitlist.objects.filter(event=entry.event, status=TicketWaitlistStatus.CONFIRMED).count()
            # A guide, not a limit: staff are told, and the person is still confirmed.
            meta = {'over_capacity': bool(capacity and confirmed > capacity), 'confirmed': confirmed, 'capacity': capacity}
        return Response({'data': TicketWaitlistAdminSerializer(entry).data, 'meta': meta})


def _event_when(event):
    """Only what the event record holds: dates and venue are never made up."""
    parts = []
    if event.starts_on:
        day = event.starts_on.strftime('%-d %B %Y')
        if event.ends_on and event.ends_on != event.starts_on:
            day = f"{event.starts_on.strftime('%-d %B')} to {event.ends_on.strftime('%-d %B %Y')}"
        parts.append(day)
    if event.venue:
        parts.append(event.venue)
    return ', '.join(parts)
