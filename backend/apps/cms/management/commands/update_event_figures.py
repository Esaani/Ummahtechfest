"""One-off data update: remove the placeholder "5,000+" attendee claim from the stored homepage hero text.

Seeders use get_or_create, so they never overwrite content already in a database. Run once per
environment after deploying the code change:

    python manage.py update_event_figures            # dry run, prints what would change
    python manage.py update_event_figures --apply    # writes the changes

Idempotent. Only the homepage hero summary is touched (the homepage figures strip no longer exists).
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.cms.models import SiteSection
from apps.cms.services import CmsCacheService

HERO_SUBTITLE = "Join developers, innovators, and visionaries for a gathering of Muslim tech talent. Bridging tradition and transformation in the heart of West Africa."
HERO_SUBTITLE_MOBILE = "Join innovators for a gathering of Muslim tech talent in Accra."


class Command(BaseCommand):
    help = 'Remove the placeholder attendee count from the stored homepage hero text.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='Write changes (default is a dry run).')

    @transaction.atomic
    def handle(self, *args, **options):
        apply = options['apply']
        changed = 0

        hero = SiteSection.objects.filter(slug='home-hero').first()
        if hero and '5,000' in (hero.content.get('subtitle', '') + hero.content.get('subtitle_mobile', '')):
            changed += 1
            self.stdout.write('section  home-hero')
            if apply:
                hero.content = {**hero.content, 'subtitle': HERO_SUBTITLE, 'subtitle_mobile': HERO_SUBTITLE_MOBILE}
                hero.save(update_fields=['content', 'updated_at'])

        if apply and changed:
            CmsCacheService.invalidate_sections()
        verb = 'Updated' if apply else 'Would update'
        self.stdout.write(self.style.SUCCESS(f'{verb} {changed} section(s).' + ('' if apply else ' Re-run with --apply.')))
