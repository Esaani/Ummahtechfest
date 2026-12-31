from unittest.mock import patch

from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import AdminRole, User
from apps.volunteers.models import (
    VolunteerAnnouncement,
    VolunteerAnnouncementDelivery,
    VolunteerApplication,
    VolunteerApplicationStatus,
    VolunteerRole,
)
from common.tasks import send_email_task


def run_now(args=None, **kwargs):
    send_email_task.run(*args)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend', RSVP_HOURLY_LIMIT=100)
class AnnouncementEmailTest(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email='staff@example.com', password='x-Long-pass-123', admin_role=AdminRole.SUBMISSIONS_REVIEWER,
        )
        self.client.force_authenticate(self.admin)
        self.ushers = VolunteerRole.objects.create(slug='ushers', name='Ushers', category='event_support')
        self.amina = self.volunteer('Amina Yusuf', 'amina@example.com', role=self.ushers)
        self.bilal = self.volunteer('Bilal Musa', 'bilal@example.com')
        self.volunteer('Pending Person', 'pending@example.com', state=VolunteerApplicationStatus.SUBMITTED)
        self.note = VolunteerAnnouncement.objects.create(title='Briefing on Friday', body="Meet at 8.\nDon't be late.")

    def volunteer(self, name, email, role=None, state=VolunteerApplicationStatus.ACCEPTED):
        return VolunteerApplication.objects.create(
            full_name=name, email=email, status=state, assigned_role=role,
            skills_summary='s', motivation='m', code_of_conduct_accepted=True,
        )

    def send(self, dry_run=False, note=None):
        url = f'/api/v1/volunteers/admin/announcements/{(note or self.note).id}/email/'
        with patch.object(send_email_task, 'apply_async', side_effect=run_now), \
                self.captureOnCommitCallbacks(execute=True):
            return self.client.post(url, {'dry_run': dry_run}, format='json')

    def test_preview_counts_and_sends_nothing(self):
        data = self.send(dry_run=True).data['data']
        self.assertEqual((data['audience'], data['will_send'], data['sent']), (2, 2, 0))
        self.assertEqual(len(mail.outbox), 0)
        self.assertFalse(VolunteerAnnouncementDelivery.objects.exists())

    def test_each_accepted_volunteer_gets_it_once_by_name(self):
        self.assertEqual(self.send().data['data']['sent'], 2)
        self.assertEqual(sorted(m.to[0] for m in mail.outbox), ['amina@example.com', 'bilal@example.com'])
        first = next(m for m in mail.outbox if m.to == ['amina@example.com'])
        self.assertEqual(first.subject, 'Amina, Briefing on Friday')
        self.assertIn("Meet at 8.\nDon't be late.", first.body)
        self.assertEqual(self.send().data['data']['sent'], 0)
        self.assertEqual(len(mail.outbox), 2)

    def test_role_announcement_reaches_only_that_role(self):
        note = VolunteerAnnouncement.objects.create(title='Ushers', body='b', target_role=self.ushers)
        self.assertEqual(self.send(note=note).data['data']['sent'], 1)
        self.assertEqual(mail.outbox[0].to, ['amina@example.com'])

    @override_settings(RSVP_HOURLY_LIMIT=1)
    def test_hourly_limit_holds_the_rest_back(self):
        self.assertEqual(self.send().data['data']['sent'], 1)
        self.assertEqual(self.send().data['data']['sent'], 0)
        self.assertEqual(len(mail.outbox), 1)

    def test_draft_is_refused_and_anonymous_is_refused(self):
        self.note.is_published = False
        self.note.save()
        self.assertEqual(self.send().status_code, status.HTTP_400_BAD_REQUEST)
        self.client.force_authenticate(None)
        self.assertEqual(self.send().status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(len(mail.outbox), 0)

    def test_queue_failure_leaves_people_eligible(self):
        url = f'/api/v1/volunteers/admin/announcements/{self.note.id}/email/'
        with patch.object(send_email_task, 'apply_async', side_effect=OSError), \
                self.captureOnCommitCallbacks(execute=True):
            self.client.post(url, {'dry_run': False}, format='json')
        self.assertEqual(self.send(dry_run=True).data['data']['eligible'], 2)
