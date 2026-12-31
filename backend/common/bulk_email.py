"""One hourly allowance for every send that goes to many people, because they share one mail server."""
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

MAX_BATCH = 100
SECONDS_BETWEEN_EMAILS = 20  # keeps a full batch inside Celery's one-hour redelivery window


def hourly_room():
    from apps.outreach.models import TicketWaitlist
    from apps.volunteers.models import VolunteerAnnouncementDelivery

    since = timezone.now() - timedelta(hours=1)
    # all_objects: an email already sent still counts if its entry was deleted afterwards
    used = TicketWaitlist.all_objects.filter(invited_at__gte=since).count()
    used += TicketWaitlist.all_objects.filter(reminded_at__gte=since).count()
    used += VolunteerAnnouncementDelivery.objects.filter(created_at__gte=since).count()
    return max(0, settings.RSVP_HOURLY_LIMIT - used)
