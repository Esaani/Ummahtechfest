"""One-off data update: replace the placeholder event figures stored in the CMS with the real ones.

Seeders use get_or_create, so they never overwrite content already in a database. Run once per
environment after deploying the code change:

    python manage.py update_event_figures            # dry run, prints what would change
    python manage.py update_event_figures --apply    # writes the changes

Idempotent. Only the homepage stats and the homepage hero summary are touched.
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.cms.models import SiteSection
from apps.cms.services import CmsCacheService

STATS_ITEMS = [
    {'icon': 'diversity_3', 'value': '70–80', 'label': 'Attendees in the room'},
    {'icon': 'public', 'value': '100+', 'label': 'Joining online'},
    {'icon': 'record_voice_over', 'value': '6+', 'label': 'Speakers and facilitators'},
    {'icon': 'rocket_launch', 'value': '1', 'label': 'Hands-on AI workshop'},
]
HERO_SUBTITLE = "Join developers, innovators, and visionaries for a gathering of Muslim tech talent. Bridging tradition and transformation in the heart of West Africa."
HERO_SUBTITLE_MOBILE = "Join innovators for a gathering of Muslim tech talent in Accra."


class Command(BaseCommand):
    help = 'Replace placeholder attendee/workshop/prize figures on the homepage with the real event figures.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='Write changes (default is a dry run).')

    @transaction.atomic
    def handle(self, *args, **options):
        apply = options['apply']
        changed = 0

        stats = SiteSection.objects.filter(slug='home-stats').first()
        if stats and stats.content.get('items') != STATS_ITEMS:
            changed += 1
            self.stdout.write('section  home-stats')
            if apply:
                stats.content = {**stats.content, 'items': STATS_ITEMS}
                stats.save(update_fields=['content', 'updated_at'])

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
