"""Asking people on the waitlist whether they are coming.

The limits here exist so nobody gets spammed: one request and at most one reminder per person per event,
a reminder only after a few days of silence, a cap on emails per hour across all events, and nothing at
all to anyone who has answered."""
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.events.models import Event
from apps.outreach.models import TicketWaitlist, TicketWaitlistStatus, WaitlistReply
from common.tasks import send_email_task

logger = logging.getLogger('ummah_tech_fest')

INVITE = 'invite'
REMINDER = 'reminder'
REMIND_AFTER = timedelta(days=3)
MAX_BATCH = 100
SECONDS_BETWEEN_EMAILS = 20  # keeps a full batch inside Celery's one-hour redelivery window
ASKABLE = (TicketWaitlistStatus.NEW, TicketWaitlistStatus.CONTACTED)


def event_is_over(event):
    last_day = event.ends_on or event.starts_on
    return bool(last_day and last_day < timezone.localdate())


def eligible(event, kind):
    qs = TicketWaitlist.objects.filter(event=event, status__in=ASKABLE, rsvp_response='')
    if kind == REMINDER:
        qs = qs.filter(invited_at__lte=timezone.now() - REMIND_AFTER, reminded_at__isnull=True)
    else:
        qs = qs.filter(invited_at__isnull=True)
    return qs.order_by('created_at', 'id')


def hourly_room():
    since = timezone.now() - timedelta(hours=1)
    # all_objects: an email already sent still counts if its entry was deleted afterwards
    used = TicketWaitlist.all_objects.filter(invited_at__gte=since).count()
    used += TicketWaitlist.all_objects.filter(reminded_at__gte=since).count()
    return max(0, settings.RSVP_HOURLY_LIMIT - used)


def plan(event, kind):
    waiting = eligible(event, kind).count()
    room = hourly_room()
    return {
        'eligible': waiting,
        'will_send': min(waiting, room, MAX_BATCH),
        'hourly_limit': settings.RSVP_HOURLY_LIMIT,
    }


def send_requests(event, kind):
    """Marks the next batch as asked, then queues the emails. Returns how many were queued."""
    field = 'reminded_at' if kind == REMINDER else 'invited_at'
    with transaction.atomic():
        # One send at a time per event, so a double click cannot email anyone twice.
        Event.objects.select_for_update().get(pk=event.pk)
        batch = list(eligible(event, kind)[:min(hourly_room(), MAX_BATCH)])
        now = timezone.now()
        for entry in batch:
            setattr(entry, field, now)
            entry.rsvp_token = entry.rsvp_token or secrets.token_urlsafe(32)
            entry.save(update_fields=[field, 'rsvp_token', 'updated_at'])
        transaction.on_commit(lambda: _queue(batch, event, kind, field))
    return len(batch)


def _queue(batch, event, kind, field):
    for position, entry in enumerate(batch):
        try:
            send_email_task.apply_async(
                args=['waitlist_confirm_request', entry.email, {
                    'full_name': entry.full_name,
                    'event_name': event.name,
                    'rsvp_token': entry.rsvp_token,
                    'is_reminder': kind == REMINDER,
                }],
                countdown=position * SECONDS_BETWEEN_EMAILS,
            )
        except Exception:
            # The queue is unreachable: these people were not emailed, so they must stay eligible.
            logger.exception('rsvp_queue_failed event=%s unsent=%s', event.slug, len(batch) - position)
            TicketWaitlist.objects.filter(pk__in=[e.pk for e in batch[position:]]).update(**{field: None})
            return


class RsvpClosed(Exception):
    pass


def is_open(entry):
    return entry.status not in (TicketWaitlistStatus.CLOSED, TicketWaitlistStatus.CONVERTED) and not event_is_over(entry.event)


def record_reply(token, attending):
    """Returns (entry, newly_confirmed). The caller sends the confirmation email."""
    with transaction.atomic():
        entry = TicketWaitlist.objects.select_related('event').filter(Q(rsvp_token=token)).first()
        if entry is None:
            return None, False
        # Lock the event first (same order as sending), so two "yes" replies cannot take the last place.
        event = Event.objects.select_for_update().get(pk=entry.event_id)
        entry = TicketWaitlist.objects.select_for_update().get(pk=entry.pk)
        entry.event = event
        if not is_open(entry):
            raise RsvpClosed
        entry.rsvp_response = WaitlistReply.YES if attending else WaitlistReply.NO
        entry.responded_at = timezone.now()
        newly_confirmed = False
        if not attending:
            entry.status = TicketWaitlistStatus.DECLINED
            entry.confirmed_at = None
            entry.confirmed_by = None
        elif entry.status != TicketWaitlistStatus.CONFIRMED:
            taken = TicketWaitlist.objects.filter(event=event, status=TicketWaitlistStatus.CONFIRMED).count()
            if event.capacity is None or taken < event.capacity:
                entry.status = TicketWaitlistStatus.CONFIRMED
                entry.confirmed_at = timezone.now()
                # Only ever one confirmation email, however often the answer is changed.
                newly_confirmed = entry.confirmation_sent_at is None
                if newly_confirmed:
                    entry.confirmation_sent_at = entry.confirmed_at
            else:
                entry.status = TicketWaitlistStatus.CONTACTED
        entry.save()
    return entry, newly_confirmed
