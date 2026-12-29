from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole
from apps.events.models import Event
from apps.outreach.models import SponsorInquiry, TicketWaitlist
from apps.outreach.tests.test_export import make_speaker
from apps.volunteers.models import VolunteerApplication

User = get_user_model()

LISTS = {
    'waitlist': '/api/v1/outreach/admin/ticket-waitlist/',
    'sponsors': '/api/v1/outreach/admin/sponsor-inquiries/',
    'speakers': '/api/v1/outreach/admin/speaker-applications/',
    'volunteers': '/api/v1/volunteers/admin/applications/',
}


def waitlist(n, start=0, **extra):
    return [
        TicketWaitlist.objects.create(
            event=Event.objects.first(), full_name=f'Person {i:03d}', email=f'p{i}@example.com', **extra,
        )
        for i in range(start, start + n)
    ]


class PaginationTest(APITestCase):
    def setUp(self):
        admin = User.objects.create_user(
            email='ops@example.com', password='SecurePass123!', is_staff=True,
            admin_role=AdminRole.SUBMISSIONS_REVIEWER,
        )
        self.client.force_authenticate(admin)
        self.url = LISTS['waitlist']

    def test_a_long_list_comes_in_pages_of_25_by_default(self):
        waitlist(60)
        body = self.client.get(self.url).json()
        self.assertEqual(len(body['data']), 25)
        self.assertEqual(body['meta'], {'page': 1, 'page_size': 25, 'total': 60, 'total_pages': 3})
        last = self.client.get(self.url, {'page': 3}).json()
        self.assertEqual(len(last['data']), 10)

    def test_pages_do_not_overlap_or_skip_even_with_identical_timestamps(self):
        from django.utils import timezone
        entries = waitlist(30)
        TicketWaitlist.objects.update(created_at=timezone.now())
        seen = []
        for page in (1, 2):
            seen += [r['id'] for r in self.client.get(self.url, {'page': page, 'page_size': 15}).json()['data']]
        self.assertEqual(len(seen), 30)
        self.assertEqual(len(set(seen)), 30)
        self.assertEqual(set(seen), {str(e.id) for e in entries})

    def test_a_page_past_the_end_gives_the_last_page(self):
        waitlist(30)
        body = self.client.get(self.url, {'page': 99}).json()
        self.assertEqual(body['meta']['page'], 2)
        self.assertEqual(len(body['data']), 5)

    def test_an_empty_list_is_one_empty_page(self):
        body = self.client.get(self.url).json()
        self.assertEqual(body['data'], [])
        self.assertEqual(body['meta'], {'page': 1, 'page_size': 25, 'total': 0, 'total_pages': 1})

    def test_bad_paging_values_are_refused(self):
        for params in ({'page': '0'}, {'page': 'x'}, {'page': '-1'}, {'page_size': '0'}, {'page_size': '101'}, {'page_size': 'all'}):
            self.assertEqual(self.client.get(self.url, params).status_code, 400, params)

    def test_search_matches_name_email_and_organisation_and_counts_only_matches(self):
        waitlist(30)
        TicketWaitlist.objects.create(
            event=Event.objects.first(), full_name='Kwame Nkrumah', email='kn@example.org', organisation='Black Star Labs',
        )
        for term, expected in (('kwame', 1), ('KN@EXAMPLE.ORG', 1), ('black star', 1), ('Person', 30), ('nobody', 0)):
            meta = self.client.get(self.url, {'q': term}).json()['meta']
            self.assertEqual(meta['total'], expected, term)

    def test_search_treats_wildcards_as_plain_text(self):
        waitlist(5)
        self.assertEqual(self.client.get(self.url, {'q': '%'}).json()['meta']['total'], 0)
        self.assertEqual(self.client.get(self.url, {'q': "'; DROP TABLE x;--"}).json()['meta']['total'], 0)

    def test_status_filter_and_unknown_status(self):
        waitlist(3)
        waitlist(2, start=3, status='contacted')
        self.assertEqual(self.client.get(self.url, {'status': 'contacted'}).json()['meta']['total'], 2)
        self.assertEqual(self.client.get(self.url, {'status': 'new', 'q': 'Person 000'}).json()['meta']['total'], 1)
        self.assertEqual(self.client.get(self.url, {'status': 'bogus'}).status_code, 400)

    def test_the_other_three_lists_page_search_and_filter_the_same_way(self):
        for i in range(30):
            SponsorInquiry.objects.create(
                full_name=f'Sponsor {i}', company_name=f'Co {i}', email=f's{i}@example.com', tier_interest='gold',
            )
            make_speaker(f'Speaker{i} Tester', 'submitted')
            VolunteerApplication.objects.create(
                full_name=f'Vol {i}', email=f'v{i}@example.com', skills_summary='s', motivation='m',
            )
        for name in ('sponsors', 'speakers', 'volunteers'):
            url = LISTS[name]
            body = self.client.get(url).json()
            self.assertEqual((len(body['data']), body['meta']['total']), (25, 30), name)
            self.assertEqual(len(self.client.get(url, {'page': 2}).json()['data']), 5, name)
            self.assertEqual(self.client.get(url, {'q': 'zzz-none'}).json()['meta']['total'], 0, name)
            self.assertEqual(self.client.get(url, {'status': 'bogus'}).status_code, 400, name)
        self.assertEqual(self.client.get(LISTS['speakers'], {'q': 'Speaker7'}).json()['meta']['total'], 1)
        self.assertEqual(self.client.get(LISTS['volunteers'], {'q': 'v12@'}).json()['meta']['total'], 1)
        self.assertEqual(self.client.get(LISTS['sponsors'], {'q': 'Co 3'}).json()['meta']['total'], 1)

    def test_lists_still_need_the_submissions_permission(self):
        finance = User.objects.create_user(
            email='fin@example.com', password='SecurePass123!', is_staff=True, admin_role=AdminRole.FINANCE,
        )
        self.client.force_authenticate(finance)
        for url in LISTS.values():
            self.assertEqual(self.client.get(url).status_code, 403, url)
        self.client.force_authenticate(None)
        for url in LISTS.values():
            self.assertIn(self.client.get(url).status_code, (401, 403), url)
