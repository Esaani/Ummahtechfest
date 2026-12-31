import csv
import io

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole
from apps.events.models import Event
from apps.outreach.models import SpeakerApplication, SponsorInquiry, TicketWaitlist
from apps.registrations.models import PassRegistration, PassType
from apps.volunteers.models import VolunteerApplication

User = get_user_model()

SPEAKERS = '/api/v1/outreach/admin/speaker-applications/export/'
VOLUNTEERS = '/api/v1/volunteers/admin/applications/export/'
ATTENDEES = '/api/v1/registrations/admin/attendees/export/'
SPONSORS = '/api/v1/outreach/admin/sponsor-inquiries/export/'
WAITLIST = '/api/v1/outreach/admin/ticket-waitlist/export/'


def rows(response):
    text = response.content.decode('utf-8-sig')
    return list(csv.reader(io.StringIO(text)))


def make_speaker(name, status, **extra):
    return SpeakerApplication.objects.create(
        full_name=name, email=f'{name.split()[0].lower()}@example.com',
        professional_title='Engineer', organization='Acme', bio='SECRET BIO TEXT',
        session_title='Talk', track='ethical_ai', session_format='panel',
        abstract='SECRET ABSTRACT', key_takeaways='x', status=status, **extra,
    )


class ExportTest(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email='ops@example.com', password='SecurePass123!', is_staff=True,
            admin_role=AdminRole.SUBMISSIONS_REVIEWER,
        )
        self.client.force_authenticate(self.admin)

    # -- access

    def test_signed_out_and_wrong_role_get_nothing(self):
        finance = User.objects.create_user(
            email='fin@example.com', password='SecurePass123!',
            is_staff=True, admin_role=AdminRole.FINANCE,
        )
        for url in (SPEAKERS, VOLUNTEERS, ATTENDEES, SPONSORS, WAITLIST):
            self.client.force_authenticate(None)
            self.assertIn(self.client.get(url).status_code, (401, 403), url)
            self.client.force_authenticate(finance)
            self.assertEqual(self.client.get(url).status_code, 403, url)

    def test_an_ordinary_signed_in_user_gets_nothing(self):
        member = User.objects.create_user(email='m@example.com', password='SecurePass123!')
        self.client.force_authenticate(member)
        for url in (SPEAKERS, VOLUNTEERS, ATTENDEES, SPONSORS, WAITLIST):
            self.assertEqual(self.client.get(url).status_code, 403, url)

    # -- speakers

    def test_speakers_default_to_accepted_and_leave_out_private_text(self):
        make_speaker('Amina Asante', 'accepted')
        make_speaker('Kofi Mensah', 'rejected')
        make_speaker('Esi Boateng', 'submitted')
        response = self.client.get(SPEAKERS)
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response['Content-Type'].startswith('text/csv'))
        self.assertIn('attachment', response['Content-Disposition'])
        self.assertEqual(response['Cache-Control'], 'no-store')
        data = rows(response)
        self.assertEqual([r[0] for r in data[1:]], ['Amina Asante'])
        self.assertNotIn('SECRET', response.content.decode())

    def test_another_status_can_be_asked_for_and_a_bad_one_is_refused(self):
        make_speaker('Kofi Mensah', 'rejected')
        self.assertEqual([r[0] for r in rows(self.client.get(SPEAKERS, {'status': 'rejected'}))[1:]], ['Kofi Mensah'])
        self.assertEqual(self.client.get(SPEAKERS, {'status': 'x"; evil'}).status_code, 400)

    def test_text_a_spreadsheet_could_run_as_a_formula_is_defused(self):
        make_speaker('=HYPERLINK("http://evil.example","x")', 'accepted')
        make_speaker('+233 24 123 4567', 'accepted')
        cells = [r[0] for r in rows(self.client.get(SPEAKERS))[1:]]
        self.assertIn('\'=HYPERLINK("http://evil.example","x")', cells)
        self.assertIn('+233 24 123 4567', cells)  # a plain phone-style value is left alone

    def test_a_deleted_application_is_not_exported(self):
        from django.utils import timezone
        make_speaker('Gone Person', 'accepted', deleted_at=timezone.now())
        self.assertEqual(rows(self.client.get(SPEAKERS))[1:], [])

    # -- volunteers

    def test_volunteers_default_to_accepted_with_contact_details_only(self):
        VolunteerApplication.objects.create(
            full_name='Yaw Owusu', email='yaw@example.com', phone='+233241234567', city='Accra',
            country='Ghana', skills_summary='SECRET SKILLS', motivation='SECRET WHY', status='accepted',
        )
        VolunteerApplication.objects.create(
            full_name='Ama Darko', email='ama@example.com', skills_summary='s', motivation='m', status='submitted',
        )
        response = self.client.get(VOLUNTEERS)
        self.assertEqual(response.status_code, 200)
        data = rows(response)
        self.assertEqual(data[0][:3], ['Name', 'Email', 'Phone'])
        self.assertEqual([r[0] for r in data[1:]], ['Yaw Owusu'])
        self.assertEqual(data[1][2], '+233 24 123 4567')  # spaced, so Excel keeps it as text
        self.assertNotIn('SECRET', response.content.decode())

    # -- downloads that follow the list on screen

    def test_all_statuses_and_the_search_box_apply_to_a_download(self):
        make_speaker('Amina Asante', 'accepted')
        make_speaker('Kofi Mensah', 'rejected')
        names = lambda params: [r[0] for r in rows(self.client.get(SPEAKERS, params))[1:]]
        self.assertEqual(names({'status': 'all'}), ['Amina Asante', 'Kofi Mensah'])
        self.assertEqual(names({'status': 'all', 'q': 'kofi'}), ['Kofi Mensah'])

    def test_sponsor_inquiries_download_without_their_free_text(self):
        SponsorInquiry.objects.create(
            full_name='Abena', company_name='Acme', email='abena@example.com',
            tier_interest='gold', requirements='SECRET NEEDS',
        )
        response = self.client.get(SPONSORS)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(rows(response)[1][:3], ['Abena', 'Acme', 'abena@example.com'])
        self.assertNotIn('SECRET', response.content.decode())
        self.assertEqual(rows(self.client.get(SPONSORS, {'q': 'nobody'}))[1:], [])

    def test_the_waitlist_download_leaves_out_confirmed_people_when_asked(self):
        event = Event.objects.order_by('created_at', 'id').first() or Event.objects.create(name='Fest', slug='fest')
        for name, state in (('Waiting', 'new'), ('Sure', 'confirmed')):
            TicketWaitlist.objects.create(event=event, full_name=name, email=f'{name}@example.com', status=state)
        response = self.client.get(WAITLIST, {'event': event.slug, 'exclude_status': 'confirmed'})
        self.assertEqual([r[0] for r in rows(response)[1:]], ['Waiting'])
        self.assertEqual(self.client.get(WAITLIST, {'event': 'no-such-event'}).status_code, 400)

    # -- attendees

    def _registration(self, first, status, email=None):
        user = User.objects.create_user(
            email=email or f'{first.lower()}@example.com', password='SecurePass123!',
            first_name=first, last_name='Tester',
        )
        pass_type = PassType.objects.get_or_create(
            slug='general', defaults={'name': 'General', 'flow': 'open'},
        )[0]
        return PassRegistration.objects.create(
            user=user, pass_type=pass_type, status=status, organization='Acme', job_title='Dev',
        )

    def test_attendees_are_confirmed_passes_without_email_by_default(self):
        self._registration('Paid', 'paid')
        self._registration('Approved', 'approved')
        self._registration('Pending', 'pending_payment')
        self._registration('Rejected', 'rejected')
        response = self.client.get(ATTENDEES)
        self.assertEqual(response.status_code, 200)
        data = rows(response)
        self.assertEqual(data[0], ['Name', 'Organisation', 'Job title', 'Pass', 'Status'])
        self.assertEqual({r[0] for r in data[1:]}, {'Paid Tester', 'Approved Tester'})
        self.assertNotIn('@example.com', response.content.decode())

    def test_attendee_email_is_only_included_when_asked_for(self):
        self._registration('Paid', 'paid')
        data = rows(self.client.get(ATTENDEES, {'include_email': '1'}))
        self.assertEqual(data[0][:2], ['Name', 'Email'])
        self.assertEqual(data[1][1], 'paid@example.com')

    def test_attendees_can_be_limited_to_one_status(self):
        self._registration('Paid', 'paid')
        self._registration('Approved', 'approved')
        data = rows(self.client.get(ATTENDEES, {'status': 'paid'}))
        self.assertEqual([r[0] for r in data[1:]], ['Paid Tester'])
        self.assertEqual(self.client.get(ATTENDEES, {'status': 'nope'}).status_code, 400)
