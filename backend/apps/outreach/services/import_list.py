"""Bringing people gathered elsewhere (a CSV export) onto one event's waitlist.

They arrive as "new", never as confirmed, and nothing is emailed: staff use "Ask to confirm" afterwards.
People already on the event's list are left exactly as they are."""
import csv
import io

from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError

from apps.events.models import Event
from apps.outreach.models import TicketWaitlist, TicketWaitlistSource
from common.form_validators import validate_email_field, validate_person_name
from common.phone import normalise_phone

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 2000
MAX_PROBLEMS_SHOWN = 20
# Compared in lower case. Anything else (declined, rejected, cancelled, invited...) is left out.
ACCEPTED_STATUSES = {'', 'approved', 'pending', 'pending_approval', 'waitlist'}


def _read(uploaded):
    if uploaded is None:
        raise ValidationError({'file': ['Choose a CSV file.']})
    if uploaded.size > MAX_BYTES:
        raise ValidationError({'file': ['The file is larger than 2 MB. Split it into smaller files.']})
    try:
        text = uploaded.read().decode('utf-8-sig')  # utf-8-sig drops the mark Excel adds
        reader = csv.DictReader(io.StringIO(text, newline=''))
        headers = [(h or '').strip().lower().replace(' ', '_') for h in reader.fieldnames or []]
        reader.fieldnames = headers
        rows = list(reader)
    except (UnicodeDecodeError, csv.Error):
        raise ValidationError({'file': ['This is not a readable CSV file. Save it as "CSV UTF-8" and try again.']})
    if 'email' not in headers or not ('name' in headers or {'first_name', 'last_name'} <= set(headers)):
        raise ValidationError({'file': ['The first line needs "email" and either "name" or "first_name" and "last_name".']})
    if len(rows) > MAX_ROWS:
        raise ValidationError({'file': [f'The file has more than {MAX_ROWS} people. Split it into smaller files.']})
    return rows


def _person(row):
    """One clean row, or the reason it cannot be used."""
    def get(*names, limit=200):
        for name in names:
            value = (row.get(name) or '').strip()
            if value:
                return value[:limit]
        return ''

    # First name, last name and email are required. Exports often leave the two name columns empty
    # and put the whole name in "name", so they are read from there when needed.
    first, last = get('first_name', limit=120), get('last_name', limit=120)
    if not (first and last):
        parts = get('name').split()
        if parts:
            first, last = parts[0], ' '.join(parts[1:]) or last
    if not first:
        return None, 'first name missing'
    if not last:
        return None, 'last name missing'
    # An unreadable phone number never blocks a person: it is optional, so it is left empty and reported.
    phone, phone_ok = normalise_phone(get('phone_number', 'phone', limit=40))
    try:
        name = validate_person_name(f'{first} {last}')
    except ValidationError:
        return None, 'name is not valid (letters, spaces, apostrophes and hyphens only)'
    try:
        email = validate_email_field(get('email', limit=255))
    except ValidationError:
        return None, 'email missing or not valid'
    try:
        created = parse_datetime(get('created_at', limit=40))
    except ValueError:
        created = None
    if created and timezone.is_naive(created):
        created = timezone.make_aware(created)
    return {
        'full_name': name, 'email': email, 'phone': phone,
        'external_id': get('guest_id', 'api_id', 'id', limit=100), 'created_at': created,
        'phone_ok': phone_ok,
    }, None


def import_waitlist(event, uploaded, dry_run=True):
    rows = _read(uploaded)
    with transaction.atomic():
        Event.objects.select_for_update().get(pk=event.pk)  # two imports cannot add the same person
        existing = {e.lower() for e in TicketWaitlist.objects.filter(event=event).values_list('email', flat=True)}
        seen, new, problems = set(), [], []
        counts = {'already_on_list': 0, 'repeated_in_file': 0, 'left_out_by_status': 0, 'invalid': 0}
        for number, row in enumerate(rows, start=2):  # line 1 holds the column names
            status = (row.get('approval_status') or '').strip().lower()
            if status not in ACCEPTED_STATUSES:
                counts['left_out_by_status'] += 1
                problems.append(f'Line {number}: status "{status[:30]}" is left out')
                continue
            person, problem = _person(row)
            if problem:
                counts['invalid'] += 1
                problems.append(f'Line {number}: {problem}')
                continue
            phone_ok = person.pop('phone_ok')
            if person['email'] in existing:
                counts['already_on_list'] += 1
            elif person['email'] in seen:
                counts['repeated_in_file'] += 1
            else:
                seen.add(person['email'])
                new.append(person)
                if not phone_ok:
                    problems.append(f'Line {number}: phone number cannot be read, so it is left empty')

        if not dry_run:
            for person in new:
                signed_up = person.pop('created_at')
                entry = TicketWaitlist.objects.create(event=event, source=TicketWaitlistSource.IMPORT, **person)
                if signed_up:  # keep when they first signed up; created_at is otherwise set to now
                    TicketWaitlist.objects.filter(pk=entry.pk).update(created_at=signed_up)

    return {
        'new': len(new), 'imported': 0 if dry_run else len(new), **counts,
        'problems': problems[:MAX_PROBLEMS_SHOWN], 'more_problems': max(0, len(problems) - MAX_PROBLEMS_SHOWN),
    }
