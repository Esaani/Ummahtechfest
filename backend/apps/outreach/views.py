import logging

from common.turnstile import RequireTurnstile
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cms.sponsorship import inquiry_tier_options
from apps.events.models import Event
from apps.outreach.models import (
    TicketWaitlist,
    TicketWaitlistStatus,
    WaitlistReply,
    SpeakerSessionFormat,
    SpeakerTrack,
    TicketWaitlistTier,
)
from apps.outreach.services import rsvp
from apps.outreach.services.event_text import event_when
from common.tasks import send_email_task
from common.telegram_monitor import monitor_event
from common.throttling import ScopedAnonRateThrottle
from apps.accounts.models import ParticipantInvite, ParticipantInviteType
from apps.outreach.models import SpeakerApplication, SpeakerApplicationStatus
from apps.outreach.serializers import (
    OutreachOptionsSerializer,
    SpeakerApplicationCreateSerializer,
    SpeakerApplicationSerializer,
    SponsorInquiryCreateSerializer,
    SponsorInquirySerializer,
    TicketWaitlistCreateSerializer,
    TicketWaitlistSerializer,
    NewsletterSubscriberCreateSerializer,
)

logger = logging.getLogger('ummah_tech_fest')


def _choice_options(choices):
    return [{'value': v, 'label': label} for v, label in choices.choices]


class OutreachOptionsView(APIView):
    """Tracks, formats, and tier options for sponsor / speaker / waitlist forms."""

    permission_classes = [AllowAny]

    def get(self, request):
        data = {
            'sponsor_tiers': inquiry_tier_options(),
            'speaker_tracks': _choice_options(SpeakerTrack),
            'speaker_formats': _choice_options(SpeakerSessionFormat),
            'ticket_waitlist_tiers': _choice_options(TicketWaitlistTier),
        }
        return Response({'data': OutreachOptionsSerializer(data).data})


class SponsorInquiryCreateView(APIView):
    permission_classes = [AllowAny, RequireTurnstile]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'

    def post(self, request):
        serializer = SponsorInquiryCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry = serializer.save()
        logger.info('sponsor_inquiry_created id=%s email=%s', inquiry.id, inquiry.email)
        monitor_event(
            'sponsor_inquiry_created',
            email=inquiry.email,
            company=inquiry.company_name,
            name=inquiry.full_name,
        )
        send_email_task.delay(
            'sponsor_inquiry_received',
            inquiry.email,
            {
                'full_name': inquiry.full_name,
                'company_name': inquiry.company_name,
                'interest': inquiry.get_tier_interest_display() if inquiry.tier_interest else '',
            },
        )
        return Response(
            {'data': SponsorInquirySerializer(inquiry).data},
            status=status.HTTP_201_CREATED,
        )


def _user_needs_speaker_onboarding(user):
    has_invite = ParticipantInvite.objects.filter(
        user=user,
        invite_type=ParticipantInviteType.SPEAKER,
        accepted_at__isnull=False,
    ).exists()
    if not has_invite:
        return False
    app = SpeakerApplication.objects.filter(user=user).first()
    return app is None


class SpeakerApplicationMeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        application = SpeakerApplication.objects.filter(user=request.user).first()
        return Response({
            'data': SpeakerApplicationSerializer(application).data if application else None,
            'meta': {
                'has_application': application is not None,
                'can_apply': application is None,
                'needs_onboarding': _user_needs_speaker_onboarding(request.user),
            },
        })


class SpeakerApplicationCreateView(APIView):
    """Open to everyone: the applicant's email is their identity (no account needed)."""

    permission_classes = [AllowAny, RequireTurnstile]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        if request.user.is_authenticated and SpeakerApplication.objects.filter(user=request.user).exists():
            return Response(
                {
                    'error': {
                        'code': 'APPLICATION_EXISTS',
                        'message': 'You have already submitted a speaker application.',
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = SpeakerApplicationCreateSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        application = serializer.save()
        logger.info('speaker_application_created id=%s email=%s', application.id, application.email)
        monitor_event(
            'speaker_application_created',
            email=application.email,
            name=application.full_name,
            session=application.session_title,
        )
        send_email_task.delay(
            'speaker_application_received',
            application.email,
            {
                'full_name': application.full_name,
                'session_title': application.session_title,
                'track': application.get_track_display(),
                'session_format': application.get_session_format_display(),
            },
        )
        return Response(
            {'data': SpeakerApplicationSerializer(application).data},
            status=status.HTTP_201_CREATED,
        )


def event_for_signup(slug):
    """The event a sign-up is for, resolved on the server from its web address.

    No address means the first event, so the sign-up form that was live before events existed keeps
    working. A closed or unknown event is refused."""
    if slug is not None and not isinstance(slug, str):
        raise ValidationError({'event': ['Invalid event.']})
    slug = (slug or '').strip()
    event = Event.objects.filter(slug=slug).first() if slug else Event.objects.order_by('created_at', 'id').first()
    if event is None:
        raise ValidationError({'event': ['This event was not found.']})
    if not event.is_open_for_signup:
        raise ValidationError({'event': ['Sign-ups for this event are closed.']})
    return event


class TicketWaitlistCreateView(APIView):
    permission_classes = [AllowAny, RequireTurnstile]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'

    def post(self, request):
        event = event_for_signup(request.data.get('event'))
        serializer = TicketWaitlistCreateSerializer(data=request.data, context={'event': event})
        serializer.is_valid(raise_exception=True)
        entry = serializer.save(event=event)
        logger.info('ticket_waitlist_created id=%s email=%s', entry.id, entry.email)
        monitor_event(
            'ticket_waitlist_joined',
            email=entry.email,
            name=entry.full_name,
        )
        send_email_task.delay(
            'ticket_waitlist_received',
            entry.email,
            {
                'full_name': entry.full_name,
                'attendance_mode': entry.get_attendance_mode_display() if entry.attendance_mode else '',
            },
        )
        return Response(
            {'data': TicketWaitlistSerializer(entry).data},
            status=status.HTTP_201_CREATED,
        )


class NewsletterSubscribeView(APIView):
    permission_classes = [AllowAny, RequireTurnstile]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'

    def post(self, request):
        serializer = NewsletterSubscriberCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscriber = serializer.save()
        logger.info('newsletter_subscribed id=%s email=%s', subscriber.id, subscriber.email)
        monitor_event(
            'newsletter_subscribed',
            email=subscriber.email,
        )
        return Response(
            {'data': {'email': subscriber.email, 'status': subscriber.status}},
            status=status.HTTP_201_CREATED,
        )


class WaitlistRsvpView(APIView):
    """The private "are you coming?" link. Reading it changes nothing (mail scanners open links);
    an answer is only recorded by a POST."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'rsvp'

    @staticmethod
    def _not_found():
        return Response(
            {'error': {'code': 'NOT_FOUND', 'message': 'This link is not valid. Use the newest email we sent you.'}},
            status=status.HTTP_404_NOT_FOUND,
        )

    @staticmethod
    def _data(entry):
        result = None
        if entry.rsvp_response == WaitlistReply.NO:
            result = 'declined'
        elif entry.rsvp_response == WaitlistReply.YES:
            result = 'confirmed' if entry.status == TicketWaitlistStatus.CONFIRMED else 'waiting'
        return {
            'first_name': (entry.full_name.split() or [''])[0],
            'event_name': entry.event.name,
            'event_when': event_when(entry.event),
            'result': result,
            'open': rsvp.is_open(entry),
        }

    def get(self, request):
        token = request.query_params.get('token', '').strip()
        entry = TicketWaitlist.objects.select_related('event').filter(rsvp_token=token).first() if token else None
        return Response({'data': self._data(entry)}) if entry else self._not_found()

    def post(self, request):
        token = str(request.data.get('token', '')).strip()
        attending = request.data.get('attending')
        if not isinstance(attending, bool):
            raise ValidationError({'attending': ['Answer yes or no.']})
        try:
            entry, newly_confirmed = rsvp.record_reply(token, attending) if token else (None, False)
        except rsvp.RsvpClosed:
            return Response(
                {'error': {'code': 'RSVP_CLOSED', 'message': 'Replies for this event are closed.'}},
                status=status.HTTP_409_CONFLICT,
            )
        if entry is None:
            return self._not_found()
        logger.info('rsvp_reply event=%s attending=%s status=%s', entry.event.slug, attending, entry.status)
        if newly_confirmed:
            send_email_task.delay('submission_status_updated', entry.email, {
                'name': entry.full_name,
                'submission_type': 'Event Ticket',
                'status_label': entry.get_status_display(),
                'event_name': entry.event.name,
                'event_when': event_when(entry.event),
            })
        return Response({'data': self._data(entry)})
