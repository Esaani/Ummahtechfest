"""One-off data update: move stored event copy from Ghana 2026 (Nov) to Ghana 2027 (Jan).

Seeders use get_or_create, so they never overwrite content that already exists in a
database. Run this once per environment after deploying the code change:

    python manage.py update_event_year            # dry run, prints what would change
    python manage.py update_event_year --apply    # writes the changes

Idempotent: re-running after --apply changes nothing. Asset paths (/assets/...) and
internal slugs are left alone.
"""

import re

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.cms.models import ScheduleSession, SiteSection
from apps.cms.services import CmsCacheService

TEXT_REPLACEMENTS = (
    ('NOV 2026', 'JAN 2027'),
    ('Ghana 2026', 'Ghana 2027'),
)


_DAY_FIRST = re.compile(r'^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$')


def _normalize_day_label(label):
    """'15 Jan 2026' -> 'Jan 15, 2027'; 'Jan 16, 2026' -> 'Jan 16, 2027'."""
    match = _DAY_FIRST.match(label.strip())
    if match:
        day, month, year = match.groups()
        label = f'{month} {int(day)}, {year}'
    return label.replace('2026', '2027')


def _fix(value):
    if isinstance(value, str):
        if value.startswith('/assets/') or value.startswith('http'):
            return value
        for old, new in TEXT_REPLACEMENTS:
            value = value.replace(old, new)
        return value
    if isinstance(value, dict):
        fixed = {k: _fix(v) for k, v in value.items()}
        if fixed.get('headline_highlight') == '2026':
            fixed['headline_highlight'] = '2027'
        return fixed
    if isinstance(value, list):
        return [_fix(v) for v in value]
    return value


class Command(BaseCommand):
    help = 'Update stored CMS sections and schedule day labels from the 2026 event to January 2027.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='Write changes (default is a dry run).')

    @transaction.atomic
    def handle(self, *args, **options):
        apply = options['apply']
        changed = 0

        for section in SiteSection.objects.all():
            new_content = _fix(section.content)
            if new_content != section.content:
                changed += 1
                self.stdout.write(f'section  {section.slug}')
                if apply:
                    section.content = new_content
                    section.save(update_fields=['content', 'updated_at'])

        for session in ScheduleSession.objects.exclude(day_date_label=''):
            new_label = _normalize_day_label(session.day_date_label)
            if new_label == session.day_date_label:
                continue
            changed += 1
            self.stdout.write(f'schedule {session.day_date_label!r} -> {new_label!r}')
            if apply:
                session.day_date_label = new_label
                session.save(update_fields=['day_date_label', 'updated_at'])

        if apply and changed:
            # Direct saves skip the admin API, so clear the cached public responses.
            CmsCacheService.invalidate_schedule()
            CmsCacheService.invalidate_sections(None)

        mode = 'Applied' if apply else 'Dry run (use --apply to write)'
        self.stdout.write(self.style.SUCCESS(f'{mode}: {changed} record(s) {"updated" if apply else "would change"}.'))
