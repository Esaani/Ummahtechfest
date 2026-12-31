from datetime import date
import csv
import io

from django.contrib.auth import get_user_model
from django.core import mail
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole
from apps.events.models import FIRST_EVENT_SLUG, Event
from apps.outreach.models import TicketWaitlist
from apps.registrations.models import PassRegistration, PassType

User = get_user_model()

EVENTS = '/api/v1/events/admin/events/'
SIGNUP = '/api/v1/outreach/ticket-waitlist/'
LIST = '/api/v1/outreach/admin/ticket-waitlist/'
ATTENDEES = '/api/v1/registrations/admin/attendees/export/'


def staff(role, email):
    return User.objects.create_user(email=email, password='SecurePass123!', is_staff=True, admin_role=role)


def signup_body(email, **extra):
    return {'full_name': 'Ama Boateng', 'email': email, 'tier_interest': 'general', **extra}


def csv_rows(response):
    return list(csv.reader(io.StringIO(response.content.decode('utf-8-sig'))))


class EventTestBase(APITestCase):
    def setUp(self):
        self.reviewer = staff(AdminRole.SUBMISSIONS_REVIEWER, 'rev@example.com')
        self.ops = staff(AdminRole.OPERATIONS, 'ops@example.com')
        self.first = Event.objects.get(slug=FIRST_EVENT_SLUG)
        self.second = Event.objects.create(name='Second Summit', slug='second-summit', capacity=2)


class EventApiTest(EventTestBase):
    def test_the_first_event_exists_after_migrating(self):
        self.assertEqual(self.first.name, 'Ummah Tech Fest Ghana 2027')
        self.assertIsNone(self.first.starts_on)  # no date is invented

    def test_a_sign_up_page_can_look_an_event_up_without_signing_in(self):
        body = self.client.get('/api/v1/events/second-summit/').json()['data']
        self.assertEqual(body['name'], 'Second Summit')
        self.assertNotIn('capacity', body)
        self.assertEqual(self.client.get('/api/v1/events/nope/').status_code, 404)

    def test_reviewers_can_list_but_only_content_staff_can_change_events(self):
        self.client.force_authenticate(self.reviewer)
        self.assertEqual(self.client.get(EVENTS).status_code, 200)
        self.assertEqual(self.client.post(EVENTS, {'name': 'Nope Event'}, format='json').status_code, 403)
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(EVENTS).status_code, (401, 403))
        finance = staff(AdminRole.FINANCE, 'fin@example.com')
        self.client.force_authenticate(finance)
        self.assertEqual(self.client.get(EVENTS).status_code, 403)

    def test_content_staff_can_list_events_and_other_roles_cannot(self):
        self.client.force_authenticate(staff(AdminRole.CONTENT_MANAGER, 'content@example.com'))
        self.assertEqual(self.client.get(EVENTS).status_code, 200)
        self.client.force_authenticate(staff(AdminRole.FINANCE, 'money@example.com'))
        self.assertEqual(self.client.get(EVENTS).status_code, 403)

    def test_creating_an_event_makes_a_web_address_and_refuses_clashes(self):
        self.client.force_authenticate(self.ops)
        made = self.client.post(EVENTS, {'name': 'Founders Night 2028', 'capacity': 80}, format='json')
        self.assertEqual(made.status_code, 201, made.content)
        self.assertEqual(made.json()['data']['slug'], 'founders-night-2028')
        again = self.client.post(EVENTS, {'name': 'Founders Night 2028'}, format='json')
        self.assertEqual(again.status_code, 400)

    def test_bad_event_details_are_refused(self):
        self.client.force_authenticate(self.ops)
        for body in (
            {'name': 'ab'},
            {'name': 'Fine Name', 'capacity': 0},
            {'name': 'Fine Name', 'starts_on': '2028-05-02', 'ends_on': '2028-05-01'},
            {'name': 'Fine Name', 'slug': '!!!'},
        ):
            self.assertEqual(self.client.post(EVENTS, body, format='json').status_code, 400, body)

    def test_events_can_be_closed_and_the_list_counts_people(self):
        TicketWaitlist.objects.create(event=self.second, full_name='A', email='a@example.com', status='confirmed')
        TicketWaitlist.objects.create(event=self.second, full_name='B', email='b@example.com')
        self.client.force_authenticate(self.ops)
        closed = self.client.patch(f'{EVENTS}{self.second.id}/', {'is_open_for_signup': False}, format='json')
        self.assertFalse(closed.json()['data']['is_open_for_signup'])
        row = next(e for e in self.client.get(EVENTS).json()['data'] if e['slug'] == 'second-summit')
        self.assertEqual((row['confirmed_count'], row['waitlist_count']), (1, 1))


class SignupTest(EventTestBase):
    def test_a_sign_up_without_an_event_goes_to_the_first_event(self):
        response = self.client.post(SIGNUP, signup_body('legacy@example.com'), format='json')
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(TicketWaitlist.objects.get(email='legacy@example.com').event, self.first)

    def test_a_sign_up_names_its_event_and_the_server_checks_it(self):
        ok = self.client.post(SIGNUP, signup_body('x@example.com', event='second-summit'), format='json')
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(TicketWaitlist.objects.get(email='x@example.com').event, self.second)
        for bad in ('nope', ['second-summit'], {'a': 1}, 5):
            self.assertEqual(self.client.post(SIGNUP, signup_body('y@example.com', event=bad), format='json').status_code, 400, bad)

    def test_a_closed_event_refuses_sign_ups(self):
        self.second.is_open_for_signup = False
        self.second.save()
        response = self.client.post(SIGNUP, signup_body('z@example.com', event='second-summit'), format='json')
        self.assertEqual(response.status_code, 400)
        self.assertFalse(TicketWaitlist.objects.filter(email='z@example.com').exists())

    def test_the_same_person_can_join_two_events_but_not_one_twice(self):
        for slug, expected in (('second-summit', 201), (FIRST_EVENT_SLUG, 201), ('second-summit', 400)):
            r = self.client.post(SIGNUP, signup_body('two@example.com', event=slug), format='json')
            self.assertEqual(r.status_code, expected, (slug, r.content))
        self.assertEqual(TicketWaitlist.objects.filter(email='two@example.com').count(), 2)


class ConfirmTest(EventTestBase):
    def setUp(self):
        super().setUp()
        self.entry = TicketWaitlist.objects.create(event=self.second, full_name='Kofi Mensah', email='kofi@example.com')
        self.url = f'{LIST}{self.entry.id}/'
        self.client.force_authenticate(self.reviewer)

    def test_confirming_records_who_and_when_and_emails_the_person_once(self):
        mail.outbox.clear()
        r = self.client.patch(self.url, {'status': 'confirmed', 'confirmed_by': 'someone-else', 'confirmed_at': '2020-01-01T00:00:00Z'}, format='json')
        self.assertEqual(r.status_code, 200, r.content)
        self.entry.refresh_from_db()
        self.assertEqual(self.entry.confirmed_by, self.reviewer)  # from the request, not the body
        self.assertGreater(self.entry.confirmed_at.year, 2024)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('Second Summit', mail.outbox[0].body)
        self.assertEqual(mail.outbox[0].to, ['kofi@example.com'])
        self.client.patch(self.url, {'status': 'confirmed'}, format='json')  # no change, no second email
        self.assertEqual(len(mail.outbox), 1)

    def test_moving_back_clears_the_confirmation(self):
        self.client.patch(self.url, {'status': 'confirmed'}, format='json')
        self.client.patch(self.url, {'status': 'contacted'}, format='json')
        self.entry.refresh_from_db()
        self.assertIsNone(self.entry.confirmed_at)
        self.assertIsNone(self.entry.confirmed_by)

    def test_confirming_past_capacity_warns_but_still_confirms(self):
        for i in range(2):
            TicketWaitlist.objects.create(
                event=self.second, full_name=f'P{i}', email=f'p{i}@example.com', status='confirmed',
            )
        r = self.client.patch(self.url, {'status': 'confirmed'}, format='json').json()
        self.assertTrue(r['meta']['over_capacity'])
        self.assertEqual((r['meta']['confirmed'], r['meta']['capacity']), (3, 2))
        self.entry.refresh_from_db()
        self.assertEqual(self.entry.status, 'confirmed')

    def test_the_lists_split_by_event_and_by_confirmed(self):
        TicketWaitlist.objects.create(event=self.first, full_name='Other Event', email='o@example.com')
        self.client.patch(self.url, {'status': 'confirmed'}, format='json')
        waiting = self.client.get(LIST, {'event': 'second-summit', 'exclude_status': 'confirmed'}).json()
        confirmed = self.client.get(LIST, {'event': 'second-summit', 'status': 'confirmed'}).json()
        self.assertEqual(waiting['meta']['total'], 0)
        self.assertEqual([r['email'] for r in confirmed['data']], ['kofi@example.com'])
        self.assertEqual(confirmed['data'][0]['event_name'], 'Second Summit')
        self.assertEqual(self.client.get(LIST, {'event': FIRST_EVENT_SLUG}).json()['meta']['total'], 1)
        self.assertEqual(self.client.get(LIST, {'event': 'nope'}).status_code, 400)
        self.assertEqual(self.client.get(LIST, {'exclude_status': 'bogus'}).status_code, 400)


class AttendeeExportTest(EventTestBase):
    def test_the_export_lists_confirmed_people_of_one_event_only(self):
        TicketWaitlist.objects.create(event=self.second, full_name='In Second', email='in2@example.com', status='confirmed')
        TicketWaitlist.objects.create(event=self.second, full_name='Still Waiting', email='w@example.com')
        TicketWaitlist.objects.create(event=self.first, full_name='In First', email='in1@example.com', status='confirmed')
        member = User.objects.create_user(email='paid@example.com', password='SecurePass123!', first_name='Paid', last_name='Holder')
        pass_type = PassType.objects.create(slug='general-pass', name='General', flow='open')
        PassRegistration.objects.create(user=member, pass_type=pass_type, status='paid')
        self.client.force_authenticate(self.reviewer)
        second = csv_rows(self.client.get(ATTENDEES, {'event': 'second-summit'}))
        self.assertEqual([r[0] for r in second[1:]], ['In Second'])
        first = csv_rows(self.client.get(ATTENDEES))
        self.assertEqual({r[0] for r in first[1:]}, {'In First', 'Paid Holder'})
        self.assertNotIn('@example.com', self.client.get(ATTENDEES).content.decode())
        self.assertEqual(self.client.get(ATTENDEES, {'event': 'nope'}).status_code, 400)


class MigrationTest(TransactionTestCase):
    """The real migration steps, run on a database that already holds waitlist rows."""

    def test_existing_waitlist_rows_end_up_on_the_first_event(self):
        executor = MigrationExecutor(connection)
        executor.migrate([('outreach', '0009_sponsor_interest_and_phone')])
        old_apps = executor.loader.project_state([('outreach', '0009_sponsor_interest_and_phone')]).apps
        Old = old_apps.get_model('outreach', 'TicketWaitlist')
        Old.objects.create(full_name='Before Events', email='before@example.com')
        Old.objects.create(full_name='Also Before', email='also@example.com')

        executor = MigrationExecutor(connection)
        executor.migrate([('outreach', '0012_ticketwaitlist_event_required')])
        # Read the table as it was after those steps: later migrations add columns today's model expects.
        new_apps = executor.loader.project_state([('outreach', '0012_ticketwaitlist_event_required')]).apps
        rows = new_apps.get_model('outreach', 'TicketWaitlist').objects.filter(
            email__in=['before@example.com', 'also@example.com'],
        )
        self.assertEqual(rows.count(), 2)
        self.assertEqual({r.event.slug for r in rows}, {FIRST_EVENT_SLUG})

        executor = MigrationExecutor(connection)
        executor.migrate(executor.loader.graph.leaf_nodes())  # leave the database as other tests expect it


class CurrentEventTest(APITestCase):
    URL = '/api/v1/events/current/'

    def test_returns_first_open_event_without_capacity(self):
        Event.objects.filter(slug=FIRST_EVENT_SLUG).update(venue='Hall A', capacity=70)
        Event.objects.create(name='Later', slug='later', is_open_for_signup=True)
        data = self.client.get(self.URL).json()['data']
        self.assertEqual(data['slug'], FIRST_EVENT_SLUG)
        self.assertEqual(data['venue'], 'Hall A')
        self.assertNotIn('capacity', data)

    def test_skips_an_event_that_has_ended(self):
        Event.objects.update(starts_on=date(2020, 1, 1), ends_on=None, is_open_for_signup=True)
        Event.objects.create(name='Next Summit', slug='next-summit')
        self.assertEqual(self.client.get('/api/v1/events/current/').json()['data']['slug'], 'next-summit')

    def test_staff_can_give_an_event_an_image_and_text_that_the_public_sees(self):
        self.client.force_authenticate(staff(AdminRole.CONTENT_MANAGER, 'img@example.com'))
        event = Event.objects.first()
        url = f'{EVENTS}{event.id}/'
        self.assertEqual(self.client.patch(url, {'image_url': 'not a link'}, format='json').status_code, 400)
        data = {'image_url': 'https://media.example.com/a.jpg', 'description': 'A day of talks'}
        self.assertEqual(self.client.patch(url, data, format='json').status_code, 200)
        self.client.force_authenticate(None)
        public = self.client.get(f'/api/v1/events/{event.slug}/').json()['data']
        self.assertEqual({k: public[k] for k in data}, data)

    def test_the_format_must_be_one_of_the_listed_choices(self):
        self.client.force_authenticate(staff(AdminRole.CONTENT_MANAGER, 'fmt@example.com'))
        url = f'{EVENTS}{Event.objects.first().id}/'
        self.assertEqual(self.client.patch(url, {'format_label': 'in persn'}, format='json').status_code, 400)
        for value in ('Online', ''):
            self.assertEqual(self.client.patch(url, {'format_label': value}, format='json').status_code, 200)

    def test_skips_a_closed_event(self):
        Event.objects.filter(slug=FIRST_EVENT_SLUG).update(is_open_for_signup=False)
        Event.objects.create(name='Open one', slug='open-one', is_open_for_signup=True)
        self.assertEqual(self.client.get(self.URL).json()['data']['slug'], 'open-one')

    def test_none_when_there_are_no_events(self):
        Event.all_objects.all().delete()
        self.assertIsNone(self.client.get(self.URL).json()['data'])

    def test_time_and_format_are_public_and_staff_can_set_them(self):
        user = staff(AdminRole.CONTENT_MANAGER, 'cms@example.com')
        self.client.force_authenticate(user)
        event = Event.objects.get(slug=FIRST_EVENT_SLUG)
        res = self.client.patch(f'{EVENTS}{event.id}/', {'time_label': '1:30 - 4:00 PM GMT', 'format_label': 'In person + online'}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        self.client.force_authenticate(None)
        data = self.client.get(self.URL).json()['data']
        self.assertEqual(data['time_label'], '1:30 - 4:00 PM GMT')
        self.assertEqual(data['format_label'], 'In person + online')
