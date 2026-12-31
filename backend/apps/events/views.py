import logging

from django.utils import timezone
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event
from apps.events.serializers import EventAdminSerializer, EventPublicSerializer
from common.admin_roles import PERM_CMS_MANAGE, PERM_SUBMISSIONS_MANAGE, user_has_admin_permission
from common.permissions import HasAdminPermission

logger = logging.getLogger('ummah_tech_fest')


def with_counts(queryset):
    live = Q(waitlist_entries__deleted_at__isnull=True)
    return queryset.annotate(
        confirmed_count=Count('waitlist_entries', filter=live & Q(waitlist_entries__status='confirmed')),
        waitlist_count=Count('waitlist_entries', filter=live & ~Q(waitlist_entries__status__in=['confirmed', 'declined'])),
    )


class PublicEventView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        event = get_object_or_404(Event, slug=slug)
        return Response({'data': EventPublicSerializer(event).data})


class CurrentEventView(APIView):
    """The event public pages describe: the oldest one open for sign-up that has not ended, else the oldest."""

    permission_classes = [AllowAny]

    def get(self, request):
        events = Event.objects.order_by('created_at', 'id')
        today = timezone.localdate()
        not_ended = (
            Q(ends_on__gte=today)
            | Q(ends_on__isnull=True, starts_on__gte=today)
            | Q(ends_on__isnull=True, starts_on__isnull=True)
        )
        event = events.filter(not_ended, is_open_for_signup=True).first() or events.first()
        return Response({'data': EventPublicSerializer(event).data if event else None})


class AdminEventListCreateView(APIView):
    permission_classes = [HasAdminPermission]

    @property
    def admin_permission(self):
        # Content and submissions staff can both see events; making or changing one needs content rights.
        if self.request.method == 'GET' and not user_has_admin_permission(self.request.user, PERM_CMS_MANAGE):
            return PERM_SUBMISSIONS_MANAGE
        return PERM_CMS_MANAGE

    def get(self, request):
        events = with_counts(Event.objects.all()).order_by('created_at', 'id')
        return Response({'data': EventAdminSerializer(events, many=True).data})

    def post(self, request):
        serializer = EventAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        logger.info('event_created slug=%s user_id=%s', event.slug, request.user.id)
        event = with_counts(Event.objects.filter(pk=event.pk)).get()
        return Response({'data': EventAdminSerializer(event).data}, status=status.HTTP_201_CREATED)


class AdminEventDetailView(APIView):
    permission_classes = [HasAdminPermission]
    admin_permission = PERM_CMS_MANAGE

    def patch(self, request, event_id):
        event = get_object_or_404(Event, id=event_id)
        serializer = EventAdminSerializer(event, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        logger.info('event_updated slug=%s user_id=%s', event.slug, request.user.id)
        event = with_counts(Event.objects.filter(pk=event.pk)).get()
        return Response({'data': EventAdminSerializer(event).data})
