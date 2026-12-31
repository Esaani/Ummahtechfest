import logging
from datetime import timedelta

from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.registrations.models import PassRegistration, PassRegistrationStatus, PassType
from common.tasks import send_email_task
from apps.registrations.serializers import (
    PassTypeAdminSerializer,
)
from common.admin_roles import PERM_CMS_MANAGE, PERM_SUBMISSIONS_MANAGE
from common.csv_export import csv_response, requested_status
from common.permissions import HasAnyAdminPermission
from common.permissions import HasAdminPermission
from common.telegram_monitor import monitor_event
from common.throttling import ScopedUserRateThrottle
from apps.registrations.services import DashboardCacheService

logger = logging.getLogger('ummah_tech_fest')


class AdminPassTypeListCreateView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_CMS_MANAGE

    def get(self, request):
        types = PassType.objects.order_by('sort_order', 'name')
        return Response({'data': PassTypeAdminSerializer(types, many=True).data})

    def post(self, request):
        serializer = PassTypeAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pt = serializer.save()
        logger.info('pass_type_created slug=%s user_id=%s', pt.slug, request.user.id)
        return Response({'data': PassTypeAdminSerializer(pt).data}, status=status.HTTP_201_CREATED)


class AdminPassTypeDetailView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_CMS_MANAGE

    def patch(self, request, pass_type_id):
        pt = get_object_or_404(PassType, id=pass_type_id)
        serializer = PassTypeAdminSerializer(pt, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        pt = serializer.save()
        return Response({'data': PassTypeAdminSerializer(pt).data})

    def delete(self, request, pass_type_id):
        pt = get_object_or_404(PassType, id=pass_type_id)
        pt.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminAttendeeExportView(APIView):
    """Confirmed attendees of one event, for sharing with a venue or host.

    Default: confirmed waitlist entries for the event, plus paid and approved passes. Passes are not
    linked to events yet, so they are listed under the first event only. Email addresses are left out
    unless ?include_email=1, so a sheet shared outside the team holds only what the other side needs.
    ?event= is the event's web address (default: the first event); ?status= limits it to one pass
    status and leaves the waitlist out."""

    permission_classes = [HasAdminPermission]
    admin_permission = PERM_SUBMISSIONS_MANAGE
    CONFIRMED = (PassRegistrationStatus.PAID, PassRegistrationStatus.APPROVED)

    def get(self, request):
        from rest_framework.exceptions import ValidationError

        from apps.events.models import Event
        from apps.outreach.models import TicketWaitlist, TicketWaitlistStatus

        events = Event.objects.order_by('created_at', 'id')
        slug = request.query_params.get('event')
        event = events.filter(slug=slug).first() if slug else events.first()
        if event is None:
            raise ValidationError({'event': ['This event was not found.']})
        has_passes = event == events.first()

        if 'status' in request.query_params:
            statuses = [requested_status(request, PassRegistrationStatus.choices, None)]
            label, with_waitlist = statuses[0], False
        else:
            statuses, label, with_waitlist = list(self.CONFIRMED), 'confirmed', True
        with_email = request.query_params.get('include_email') == '1'

        passes = PassRegistration.objects.none()
        if has_passes:
            passes = PassRegistration.objects.filter(status__in=statuses).select_related('user', 'pass_type')
        waitlist = TicketWaitlist.objects.none()
        if with_waitlist:
            waitlist = TicketWaitlist.objects.filter(event=event, status=TicketWaitlistStatus.CONFIRMED)

        people = [
            (r.user.full_name, r.user.email, r.organization, r.job_title, r.pass_type.name, r.get_status_display())
            for r in passes
        ] + [
            (w.full_name, w.email, w.organisation, '', f'{w.get_tier_interest_display()} (waitlist)', 'Confirmed')
            for w in waitlist
        ]
        term = request.query_params.get('q', '').strip()[:100].lower()
        if term:  # name, email or organisation, as the Submissions search box does
            people = [p for p in people if any(term in (value or '').lower() for value in p[:3])]
        people.sort(key=lambda p: (p[0].lower(), p[1].lower()))
        logger.info(
            'export kind=attendees event=%s status=%s email=%s rows=%s user_id=%s',
            event.slug, label, with_email, len(people), request.user.id,
        )
        header = ['Name', *(['Email'] if with_email else []), 'Organisation', 'Job title', 'Pass', 'Status']
        return csv_response(
            f'attendees-{event.slug}-{label}-{timezone.localdate()}.csv',
            header,
            (
                [name, *([email] if with_email else []), organisation, job_title, pass_name, status_label]
                for name, email, organisation, job_title, pass_name, status_label in people
            ),
        )


class AdminDashboardStatsView(APIView):
    """Aggregate stats for the admin dashboard — one request, all panels."""

    permission_classes = [HasAnyAdminPermission]

    def get(self, request):
        from rest_framework.exceptions import ValidationError

        from apps.events.models import Event

        # ?event= limits the registration figures to one event. Speakers, volunteers, donations and
        # sponsors are not tied to an event, so they always show the whole platform.
        event_slug = request.query_params.get('event') or None
        event = None
        if event_slug:
            event = Event.objects.filter(slug=event_slug).first()
            if event is None:
                raise ValidationError({'event': ['This event was not found.']})
        cached_data = DashboardCacheService.get_stats(event_slug)
        if cached_data:
            return Response({'data': cached_data, 'meta': {'cached': True}})

        from apps.outreach.models import (
            SpeakerApplication, SpeakerApplicationStatus, SponsorInquiry, TicketWaitlist, TicketWaitlistStatus,
        )
        from apps.volunteers.models import VolunteerApplication, VolunteerApplicationStatus
        from apps.payments.models import Donation, Payment, PaymentStatus, PaymentPurpose

        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)

        # ── Registrations ──────────────────────────────────────────────
        reg_qs = PassRegistration.objects.filter(deleted_at__isnull=True)
        # Free General Attendee Pass registrations (public form) count as registrations too
        free_qs = TicketWaitlist.objects.filter(deleted_at__isnull=True)
        if event:
            free_qs = free_qs.filter(event=event)
            # Passes are not linked to events yet, so they belong to the first event only.
            if event != Event.objects.order_by('created_at', 'id').first():
                reg_qs = reg_qs.none()
        free_total = free_qs.count()
        confirmed_total = (
            free_qs.filter(status=TicketWaitlistStatus.CONFIRMED).count()
            + reg_qs.filter(status__in=[PassRegistrationStatus.PAID, PassRegistrationStatus.APPROVED]).count()
        )
        free_new = free_qs.filter(status=TicketWaitlistStatus.NEW).count()
        reg_total = reg_qs.count() + free_total
        reg_approved = reg_qs.filter(status=PassRegistrationStatus.APPROVED).count()
        reg_paid = reg_qs.filter(status=PassRegistrationStatus.PAID).count()
        unconfirmed = free_qs.filter(status__in=[TicketWaitlistStatus.NEW, TicketWaitlistStatus.CONTACTED])
        reg_not_asked = unconfirmed.filter(invited_at__isnull=True).count()
        reg_asked = unconfirmed.filter(invited_at__isnull=False).count()
        reg_declined = free_qs.filter(status=TicketWaitlistStatus.DECLINED).count()
        reg_pending = reg_qs.filter(
            status__in=[PassRegistrationStatus.SUBMITTED, PassRegistrationStatus.UNDER_REVIEW]
        ).count() + free_new

        # 30-day trend: count registrations grouped by date
        trend_qs = (
            reg_qs.filter(created_at__gte=thirty_days_ago)
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        free_trend_qs = (
            free_qs.filter(created_at__gte=thirty_days_ago)
            .annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
        )
        trend_by_date = {}
        for row in list(trend_qs) + list(free_trend_qs):
            key = str(row['date'])
            trend_by_date[key] = trend_by_date.get(key, 0) + row['count']
        registration_trend = [{'date': d, 'count': trend_by_date[d]} for d in sorted(trend_by_date)]

        # ── Speakers ───────────────────────────────────────────────────
        speaker_qs = SpeakerApplication.objects.filter(deleted_at__isnull=True)
        speaker_total = speaker_qs.count()
        speaker_pending = speaker_qs.filter(status=SpeakerApplicationStatus.SUBMITTED).count()
        speaker_approved = speaker_qs.filter(status=SpeakerApplicationStatus.ACCEPTED).count()
        speaker_rejected = speaker_qs.filter(status=SpeakerApplicationStatus.REJECTED).count()

        # ── Volunteers ─────────────────────────────────────────────────
        vol_qs = VolunteerApplication.objects.filter(deleted_at__isnull=True)
        vol_total = vol_qs.count()
        vol_pending = vol_qs.filter(status=VolunteerApplicationStatus.SUBMITTED).count()
        vol_approved = vol_qs.filter(status=VolunteerApplicationStatus.ACCEPTED).count()
        vol_rejected = vol_qs.filter(status=VolunteerApplicationStatus.REJECTED).count()

        # ── Donations ──────────────────────────────────────────────────
        donation_payments = Payment.objects.filter(
            purpose=PaymentPurpose.DONATION,
            status=PaymentStatus.SUCCESS,
            deleted_at__isnull=True,
        )
        donation_total_amount = donation_payments.aggregate(total=Sum('amount'))['total'] or 0
        donation_count = donation_payments.count()

        # ── Sponsors ───────────────────────────────────────────────────
        sponsor_qs = SponsorInquiry.objects.filter(deleted_at__isnull=True)
        sponsor_total = sponsor_qs.count()

        # ── CMS schedule quick count ───────────────────────────────────
        from apps.cms.models import ScheduleSession
        schedule_count = ScheduleSession.objects.filter(deleted_at__isnull=True).count()

        data = {
            'registrations': {
                'total': reg_total,
                'free_seat': free_total,
                'approved': reg_approved,
                'paid': reg_paid,
                'not_asked': reg_not_asked,
                'asked': reg_asked,
                'declined': reg_declined,
                'pending': reg_pending,
                'confirmed': confirmed_total,
                'trend': registration_trend,
            },
            'event': {'slug': event.slug, 'name': event.name, 'capacity': event.capacity} if event else None,
            'speakers': {
                'total': speaker_total,
                'pending': speaker_pending,
                'approved': speaker_approved,
                'rejected': speaker_rejected,
            },
            'volunteers': {
                'total': vol_total,
                'pending': vol_pending,
                'approved': vol_approved,
                'rejected': vol_rejected,
            },
            'donations': {
                'total_amount': float(donation_total_amount),
                'count': donation_count,
            },
            'sponsors': {
                'total': sponsor_total,
            },
            'schedule': {
                'session_count': schedule_count,
            },
        }
        DashboardCacheService.set_stats(data, event_slug)
        return Response({'data': data, 'meta': {'cached': False}})
