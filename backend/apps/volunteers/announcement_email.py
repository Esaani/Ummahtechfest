"""Emailing an announcement to accepted volunteers.

Nobody gets the same announcement twice, and sends share the hourly email limit."""
import logging

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.volunteers.models import (
    VolunteerAnnouncement,
    VolunteerAnnouncementDelivery,
    VolunteerApplication,
    VolunteerApplicationStatus,
)
from common.bulk_email import MAX_BATCH, SECONDS_BETWEEN_EMAILS, hourly_room
from common.tasks import send_email_task

logger = logging.getLogger('ummah_tech_fest')


def audience(announcement):
    qs = VolunteerApplication.objects.filter(status=VolunteerApplicationStatus.ACCEPTED)
    if announcement.target_role_id:
        qs = qs.filter(assigned_role_id=announcement.target_role_id)
    return qs


def eligible(announcement):
    sent = VolunteerAnnouncementDelivery.objects.filter(announcement=announcement).values('application_id')
    return audience(announcement).exclude(id__in=sent).select_related('user').order_by('created_at', 'id')


def plan(announcement):
    waiting = eligible(announcement).count()
    return {
        'eligible': waiting,
        'audience': audience(announcement).count(),
        'will_send': min(waiting, hourly_room(), MAX_BATCH),
        'hourly_limit': settings.RSVP_HOURLY_LIMIT,
    }


def send(announcement):
    """Records the next batch, then queues the emails. Returns how many were queued."""
    with transaction.atomic():
        # One send at a time, so a double click cannot email anyone twice.
        announcement = VolunteerAnnouncement.objects.select_for_update().get(pk=announcement.pk)
        batch = list(eligible(announcement)[:min(hourly_room(), MAX_BATCH)])
        deliveries = [
            VolunteerAnnouncementDelivery.objects.create(announcement=announcement, application=application)
            for application in batch
        ]
        transaction.on_commit(lambda: _queue(announcement, batch, deliveries))
    return len(batch)


def _queue(announcement, batch, deliveries):
    for position, application in enumerate(batch):
        try:
            send_email_task.apply_async(
                args=['volunteer_announcement', application.applicant_email, {
                    'full_name': application.applicant_name,
                    'first_name': application.applicant_first_name,
                    'announcement_title': ' '.join(announcement.title.split()),
                    'announcement_body': announcement.body,
                }],
                countdown=position * SECONDS_BETWEEN_EMAILS,
            )
        except Exception:
            # The queue is unreachable: these people were not emailed, so they must stay eligible.
            logger.exception('announcement_queue_failed id=%s unsent=%s', announcement.id, len(batch) - position)
            VolunteerAnnouncementDelivery.objects.filter(
                pk__in=[d.pk for d in deliveries[position:]]
            ).update(deleted_at=timezone.now())
            return
