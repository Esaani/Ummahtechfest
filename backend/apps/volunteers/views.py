import logging

from common.turnstile import RequireTurnstile
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.volunteers.models import (
    VolunteerAnnouncement,
    VolunteerApplication,
    VolunteerApplicationStatus,
    VolunteerTask,
)
from apps.volunteers.serializers import (
    VolunteerAnnouncementSerializer,
    VolunteerApplicationSerializer,
    VolunteerApplicationWithdrawSerializer,
    VolunteerTaskSerializer,
)
from apps.volunteers.services import VolunteerRoleCacheService
from common.tasks import send_email_task
from common.telegram_monitor import monitor_event
from common.throttling import ScopedAnonRateThrottle, ScopedUserRateThrottle

logger = logging.getLogger('ummah_tech_fest')


class VolunteerRoleListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        roles = VolunteerRoleCacheService.get_active_roles()
        return Response({'data': roles})


class VolunteerApplicationCreateView(APIView):
    """Public: anyone can apply; their email is their identity (no account needed)."""

    permission_classes = [AllowAny, RequireTurnstile]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'

    def post(self, request):
        serializer = VolunteerApplicationSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        application = serializer.save()
        logger.info('volunteer_application_submitted application_id=%s email=%s', application.id, application.email)
        pathway = application.preferred_roles.first()
        monitor_event(
            'volunteer_application_submitted',
            email=application.email,
            pathway=pathway.name if pathway else '',
        )
        send_email_task.delay(
            'volunteer_application_received',
            application.email,
            {
                'first_name': application.applicant_first_name,
                'pathway_name': pathway.name if pathway else '',
                'status_token': application.status_token,
            },
        )
        # The token is never returned here: it only travels by email, so email stays the proof of identity
        return Response({'data': VolunteerApplicationSerializer(application).data}, status=status.HTTP_201_CREATED)


def _application_for_token(token):
    token = (token or '').strip()
    if not token:
        return None
    return (
        VolunteerApplication.objects.filter(status_token=token)
        .select_related('assigned_role')
        .prefetch_related('preferred_roles')
        .first()
    )


class VolunteerApplicationStatusView(APIView):
    """Applicant checks or withdraws their application using the private link emailed to them."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedAnonRateThrottle]
    throttle_scope = 'public_form'

    @staticmethod
    def _not_found():
        return Response(
            {'error': {'code': 'NOT_FOUND', 'message': 'We could not find that application. Use the link from your confirmation email.'}},
            status=status.HTTP_404_NOT_FOUND,
        )

    def get(self, request):
        application = _application_for_token(request.query_params.get('token'))
        if not application:
            return self._not_found()
        return Response({
            'data': VolunteerApplicationSerializer(application).data,
            'meta': {'can_withdraw': application.can_withdraw},
        })

    def patch(self, request):
        application = _application_for_token(request.data.get('token'))
        if not application:
            return self._not_found()
        withdraw_serializer = VolunteerApplicationWithdrawSerializer(
            data=request.data, context={'application': application},
        )
        withdraw_serializer.is_valid(raise_exception=True)
        old_status = application.status
        application.status = VolunteerApplicationStatus.WITHDRAWN
        application.save(update_fields=['status', 'updated_at'])
        from apps.volunteers.models import VolunteerApplicationStatusHistory
        VolunteerApplicationStatusHistory.objects.create(
            application=application,
            from_status=old_status,
            to_status=application.status,
            changed_by=None,
            note='Withdrawn by applicant before review',
        )
        logger.info('volunteer_application_withdrawn application_id=%s', application.id)
        monitor_event('volunteer_application_withdrawn', email=application.applicant_email)
        return Response({
            'data': VolunteerApplicationSerializer(application).data,
            'meta': {'can_withdraw': False},
        })


# ── Volunteer Portal ──────────────────────────────────────────────────────────

def _get_accepted_application(user):
    """Return the accepted VolunteerApplication for the user, or None."""
    return (
        VolunteerApplication.objects.filter(
            user=user,
            status=VolunteerApplicationStatus.ACCEPTED,
        )
        .select_related('assigned_role')
        .prefetch_related('preferred_roles')
        .first()
    )


def _tasks_for_application(application):
    """Tasks visible to this volunteer: individual tasks + role-wide tasks for their role."""
    q = Q(application=application)
    if application.assigned_role_id:
        q |= Q(target_role=application.assigned_role, application__isnull=True)
    return VolunteerTask.objects.filter(q)


def _announcements_for_application(application):
    """Announcements for all volunteers + role-specific ones for this volunteer."""
    q = Q(target_role__isnull=True)
    if application.assigned_role_id:
        q |= Q(target_role=application.assigned_role)
    return VolunteerAnnouncement.objects.filter(q, is_published=True)


class VolunteerPortalSummaryView(APIView):
    """Dashboard summary: application info, task counts, and latest announcements."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        application = _get_accepted_application(request.user)
        if application is None:
            return Response(
                {'error': {'code': 'NOT_ACCEPTED', 'message': 'Volunteer portal is only available to accepted volunteers.'}},
                status=status.HTTP_403_FORBIDDEN,
            )
        tasks = _tasks_for_application(application)
        task_summary = {
            'pending': tasks.filter(status='pending').count(),
            'in_progress': tasks.filter(status='in_progress').count(),
            'done': tasks.filter(status='done').count(),
        }
        recent_announcements = _announcements_for_application(application).select_related('target_role')[:5]
        return Response({
            'data': {
                'application': VolunteerApplicationSerializer(application).data,
                'task_summary': task_summary,
                'recent_announcements': VolunteerAnnouncementSerializer(recent_announcements, many=True).data,
            }
        })


class VolunteerPortalTaskListView(APIView):
    """List all tasks for the authenticated accepted volunteer."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        application = _get_accepted_application(request.user)
        if application is None:
            return Response(
                {'error': {'code': 'NOT_ACCEPTED', 'message': 'Volunteer portal is only available to accepted volunteers.'}},
                status=status.HTTP_403_FORBIDDEN,
            )
        tasks = _tasks_for_application(application)
        return Response({'data': VolunteerTaskSerializer(tasks, many=True).data})


class VolunteerPortalTaskUpdateView(APIView):
    """Volunteer marks their own task as pending or done."""

    permission_classes = [IsAuthenticated]

    def patch(self, request, task_id):
        application = _get_accepted_application(request.user)
        if application is None:
            return Response(
                {'error': {'code': 'NOT_ACCEPTED', 'message': 'Volunteer portal is only available to accepted volunteers.'}},
                status=status.HTTP_403_FORBIDDEN,
            )
        task = get_object_or_404(_tasks_for_application(application), id=task_id)
        serializer = VolunteerTaskSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'data': serializer.data})


class VolunteerPortalAnnouncementListView(APIView):
    """List published announcements visible to the authenticated accepted volunteer."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        application = _get_accepted_application(request.user)
        if application is None:
            return Response(
                {'error': {'code': 'NOT_ACCEPTED', 'message': 'Volunteer portal is only available to accepted volunteers.'}},
                status=status.HTTP_403_FORBIDDEN,
            )
        announcements = _announcements_for_application(application).select_related('target_role')
        return Response({'data': VolunteerAnnouncementSerializer(announcements, many=True).data})
