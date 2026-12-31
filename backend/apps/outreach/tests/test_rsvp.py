from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole
from apps.events.models import Event
from apps.outreach.models import TicketWaitlist

INVITE = '/api/v1/outreach/admin/ticket-waitlist/invite/'
RSVP = '/api/v1/outreach/rsvp/'


class RsvpTest(APITestCase):
    def setUp(self):
        self.admin = get_user_model().objects.create_user(
            email='ops@example.com', password='SecurePass123!', is_staff=True,
            admin_role=AdminRole.SUBMISSIONS_REVIEWER,
        )
        self.event = Event.objects.create(name='Fest', slug='fest-rsvp', capacity=1)

    def person(self, name, **extra):
        return TicketWaitlist.objects.create(
            event=self.event, full_name=name, email=f'{name.lower()}@example.com', **extra,
        )

    def send(self, kind='invite', dry_run=False):
        self.client.force_authenticate(self.admin)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.post(INVITE, {'event': 'fest-rsvp', 'kind': kind, 'dry_run': dry_run}, format='json')
        self.client.force_authenticate(None)
        return response

    def answer(self, entry, attending):
        entry.refresh_from_db()
        return self.client.post(RSVP, {'token': entry.rsvp_token, 'attending': attending}, format='json')

    def test_only_staff_can_send(self):
        self.assertIn(self.client.post(INVITE, {'event': 'fest-rsvp'}, format='json').status_code, (401, 403))

    def test_a_preview_sends_nothing(self):
        self.person('Amina')
        data = self.send(dry_run=True).data['data']
        self.assertEqual((data['will_send'], data['sent'], len(mail.outbox)), (1, 0, 0))

    def test_nobody_is_asked_twice_and_answered_or_closed_people_are_left_alone(self):
        self.person('Amina')
        self.person('Done', status='confirmed')
        self.person('Shut', status='closed')
        self.assertEqual(self.send().data['data']['sent'], 1)
        self.assertEqual(self.send().data['data']['sent'], 0)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('/rsvp?token=', mail.outbox[0].body)

    def test_one_reminder_only_and_not_before_three_days(self):
        entry = self.person('Amina')
        self.send()
        self.assertEqual(self.send('reminder').data['data']['sent'], 0)
        TicketWaitlist.objects.filter(pk=entry.pk).update(invited_at=timezone.now() - timedelta(days=4))
        self.assertEqual(self.send('reminder').data['data']['sent'], 1)
        self.assertEqual(self.send('reminder').data['data']['sent'], 0)
        self.assertEqual(len(mail.outbox), 2)

    @override_settings(RSVP_HOURLY_LIMIT=2)
    def test_the_hourly_limit_holds_across_clicks(self):
        for name in ('A1', 'B2', 'C3'):
            self.person(name)
        self.assertEqual(self.send().data['data']['sent'], 2)
        self.assertEqual(self.send().data['data']['sent'], 0)

    def test_people_stay_eligible_if_the_queue_is_down(self):
        self.person('Amina')
        with patch('apps.outreach.services.rsvp.send_email_task.apply_async', side_effect=OSError('down')):
            self.send()
        self.assertEqual(self.send().data['data']['sent'], 1)

    def test_no_emails_for_an_event_that_is_over(self):
        self.person('Amina')
        Event.objects.filter(pk=self.event.pk).update(starts_on=timezone.localdate() - timedelta(days=1))
        self.assertEqual(self.send().status_code, 400)

    def test_opening_the_link_changes_nothing(self):
        entry = self.person('Amina')
        self.send()
        entry.refresh_from_db()
        response = self.client.get(RSVP, {'token': entry.rsvp_token})
        self.assertIsNone(response.data['data']['result'])
        self.assertNotIn('email', response.data['data'])
        entry.refresh_from_db()
        self.assertEqual((entry.status, entry.rsvp_response), ('new', ''))
        self.assertEqual(self.client.get(RSVP, {'token': 'nope'}).status_code, 404)
        self.assertEqual(self.client.get(RSVP).status_code, 404)

    def test_yes_confirms_up_to_capacity_and_emails_once(self):
        first, second = self.person('Amina'), self.person('Kofi')
        self.send()
        mail.outbox.clear()
        self.assertEqual(self.answer(first, True).data['data']['result'], 'confirmed')
        self.assertEqual(self.answer(second, True).data['data']['result'], 'waiting')
        self.assertEqual(self.answer(first, False).data['data']['result'], 'declined')
        self.assertEqual(self.answer(first, True).data['data']['result'], 'confirmed')
        self.assertEqual(len(mail.outbox), 1)

    def test_no_marks_declined_and_they_are_not_asked_again(self):
        entry = self.person('Amina')
        self.send()
        self.answer(entry, False)
        entry.refresh_from_db()
        self.assertEqual(entry.status, 'declined')
        TicketWaitlist.objects.filter(pk=entry.pk).update(invited_at=timezone.now() - timedelta(days=4))
        self.assertEqual(self.send('reminder').data['data']['sent'], 0)

    def test_a_closed_entry_cannot_reply(self):
        entry = self.person('Amina')
        self.send()
        TicketWaitlist.objects.filter(pk=entry.pk).update(status='closed')
        self.assertEqual(self.answer(entry, True).status_code, 409)
