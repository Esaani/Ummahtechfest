from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from apps.cms.models import CmsPage, ScheduleSession, SiteSection


class UpdateEventYearCommandTest(TestCase):
    def setUp(self):
        SiteSection.objects.create(
            slug='home-hero',
            page=CmsPage.HOME,
            label='Home — Hero',
            content={
                'badge': 'ACCRA, GHANA • NOV 2026',
                'image_url': '/assets/images/ghana-2026-event.jpg',
                'nested': [{'headline_highlight': '2026', 'title': 'Ghana 2026'}],
            },
        )
        ScheduleSession.objects.create(
            slug='opening', event_day=1, day_label='01', day_date_label='Jan 15, 2026',
            time_label='09:00 AM', title='Opening',
        )

    def test_day_first_label_is_normalized_even_if_already_2027(self):
        ScheduleSession.objects.create(
            slug='day1-colleague', event_day=1, day_label='01', day_date_label='15 Jan 2027',
            time_label='10:00 AM', title='Colleague edited',
        )
        self._run('--apply')
        labels = set(ScheduleSession.objects.values_list('day_date_label', flat=True))
        self.assertEqual(labels, {'Jan 15, 2027'})

    def _run(self, *args):
        call_command('update_event_year', *args, stdout=StringIO())

    def test_dry_run_changes_nothing(self):
        self._run()
        self.assertEqual(SiteSection.objects.get().content['badge'], 'ACCRA, GHANA • NOV 2026')
        self.assertEqual(ScheduleSession.objects.get().day_date_label, 'Jan 15, 2026')

    def test_apply_updates_text_but_not_asset_paths_and_is_idempotent(self):
        self._run('--apply')
        content = SiteSection.objects.get().content
        self.assertEqual(content['badge'], 'ACCRA, GHANA • JAN 2027')
        self.assertEqual(content['image_url'], '/assets/images/ghana-2026-event.jpg')
        self.assertEqual(content['nested'][0], {'headline_highlight': '2027', 'title': 'Ghana 2027'})
        self.assertEqual(ScheduleSession.objects.get().day_date_label, 'Jan 15, 2027')

        out = StringIO()
        call_command('update_event_year', '--apply', stdout=out)
        self.assertIn('0 record(s)', out.getvalue())


class UpdateEventFiguresTest(TestCase):
    def test_replaces_placeholder_figures_and_is_idempotent(self):
        from io import StringIO

        from django.core.management import call_command

        SiteSection.objects.create(slug='home-stats', page='home', label='Stats', content={'items': [
            {'icon': 'diversity_3', 'value': '5,000+', 'label': 'Global Attendees'}]})
        SiteSection.objects.create(slug='home-hero', page='home', label='Hero', content={
            'subtitle': 'Join 5,000+ developers', 'subtitle_mobile': 'Join 5,000+ innovators', 'badge': 'X'})
        call_command('update_event_figures', stdout=StringIO())  # dry run changes nothing
        self.assertEqual(SiteSection.objects.get(slug='home-stats').content['items'][0]['value'], '5,000+')
        call_command('update_event_figures', '--apply', stdout=StringIO())
        self.assertEqual(SiteSection.objects.get(slug='home-stats').content['items'][0]['value'], '70–80')
        hero = SiteSection.objects.get(slug='home-hero').content
        self.assertNotIn('5,000', hero['subtitle'] + hero['subtitle_mobile'])
        self.assertEqual(hero['badge'], 'X')
        out = StringIO()
        call_command('update_event_figures', '--apply', stdout=out)
        self.assertIn('0 section', out.getvalue())
