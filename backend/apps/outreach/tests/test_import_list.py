from django.contrib.auth import get_user_model
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole
from apps.events.models import Event
from apps.outreach.models import TicketWaitlist

IMPORT = '/api/v1/outreach/admin/ticket-waitlist/import/'
HEADER = 'guest_id,name,first_name,last_name,email,phone_number,created_at,approval_status\n'


class ImportListTest(APITestCase):
    def setUp(self):
        self.admin = get_user_model().objects.create_user(
            email='ops@example.com', password='SecurePass123!', is_staff=True,
            admin_role=AdminRole.SUBMISSIONS_REVIEWER,
        )
        self.client.force_authenticate(self.admin)
        self.event = Event.objects.create(name='Fest', slug='fest-import')

    def upload(self, body, dry_run='false', header=HEADER):
        return self.client.post(IMPORT, {
            'event': 'fest-import', 'dry_run': dry_run,
            'file': SimpleUploadedFile('list.csv', ('\ufeff' + header + body).encode(), 'text/csv'),
        }, format='multipart')

    def test_approved_people_arrive_as_new_with_no_email_sent(self):
        data = self.upload('g1,,Amina,Yusuf,AMINA@example.com,+233241234567,2026-11-02T10:00:00Z,approved\n').data['data']
        self.assertEqual(data['imported'], 1)
        entry = TicketWaitlist.objects.get(event=self.event)
        self.assertEqual(
            (entry.full_name, entry.email, entry.status, entry.source, entry.external_id, entry.created_at.month),
            ('Amina Yusuf', 'amina@example.com', 'new', 'import', 'g1', 11),
        )
        self.assertEqual(len(mail.outbox), 0)

    def test_first_name_last_name_and_email_are_required_and_nothing_else(self):
        data = self.upload(
            ',Yaw Owusu,,,yaw@example.com,,,approved\n'      # names taken from "name", no phone or ID
            ',,Abena,Sarpong,abena@example.com,,,approved\n'
            ',Madonna,,,m@example.com,,,approved\n'
            ',,Kojo,,k@example.com,,,approved\n'
            ',No Email,,,,,,approved\n'
        ).data['data']
        self.assertEqual((data['imported'], data['invalid']), (2, 3))
        self.assertIn('Line 4: last name missing', data['problems'])  # one word in "name"
        self.assertEqual(
            set(TicketWaitlist.objects.values_list('full_name', flat=True)), {'Yaw Owusu', 'Abena Sarpong'},
        )

    def test_phone_numbers_are_repaired_and_an_unreadable_one_does_not_block_the_person(self):
        data = self.upload(
            '1,Ama Darko,,,ama@example.com,241234567,,approved\n'
            '2,Kofi Mensah,,,kofi@example.com,2.33241E+11,,approved\n'
        ).data['data']
        self.assertEqual(data['imported'], 2)
        self.assertEqual(TicketWaitlist.objects.get(email='ama@example.com').phone, '+233241234567')
        self.assertEqual(TicketWaitlist.objects.get(email='kofi@example.com').phone, '')
        self.assertIn('Line 3: phone number cannot be read, so it is left empty', data['problems'])

    def test_a_preview_saves_nothing(self):
        data = self.upload('g1,Amina Yusuf,,,a@example.com,,,Approved\n', dry_run='true').data['data']
        self.assertEqual((data['new'], data['imported'], TicketWaitlist.objects.count()), (1, 0, 0))

    def test_existing_repeated_declined_and_bad_rows_are_left_alone(self):
        TicketWaitlist.objects.create(event=self.event, full_name='Kept', email='kept@example.com', status='confirmed')
        data = self.upload(
            '1,Other Name,,,kept@example.com,,,approved\n'
            '2,Kofi Mensah,,,kofi@example.com,,,approved\n'
            '3,Kofi Mensah,,,KOFI@example.com,,,approved\n'
            '4,Esi Boateng,,,esi@example.com,,,declined\n'
            '5,Bad Email,,,not-an-email,,,approved\n'
            '6,<script>x</script>,,,x@example.com,,,approved\n'
        ).data['data']
        self.assertEqual(
            (data['imported'], data['already_on_list'], data['repeated_in_file'], data['left_out_by_status'], data['invalid']),
            (1, 1, 1, 1, 2),
        )
        self.assertEqual(TicketWaitlist.objects.get(email='kept@example.com').full_name, 'Kept')

    def test_a_file_without_the_needed_columns_is_refused(self):
        self.assertEqual(self.upload('a,b\n', header='one,two\n').status_code, 400)

    def test_only_submissions_staff_can_import(self):
        self.client.force_authenticate(None)
        self.assertIn(self.upload('1,Ama Darko,,,a@example.com,,,approved\n').status_code, (401, 403))
