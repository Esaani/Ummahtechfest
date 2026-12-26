from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from apps.outreach.models import TicketWaitlist, TicketWaitlistStatus

User = get_user_model()
URL = '/api/v1/registrations/admin/dashboard/stats/'


class DashboardFreeRegistrationsTest(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser(email='root@example.com', password='x'))

    def test_free_registrations_are_counted(self):
        before = self.client.get(URL).data['data']['registrations']
        TicketWaitlist.objects.create(full_name='Ama Boateng', email='ama@example.com')
        TicketWaitlist.objects.create(
            full_name='Kojo Mensah', email='kojo@example.com', status=TicketWaitlistStatus.CONTACTED,
        )
        after = self.client.get(URL).data['data']['registrations']  # cache is invalidated on save
        self.assertEqual(after['total'], before['total'] + 2)
        self.assertEqual(after['free_seat'], 2)
        self.assertEqual(after['pending'], before['pending'] + 1)  # only the 'new' one awaits contact
        self.assertEqual(sum(d['count'] for d in after['trend']), sum(d['count'] for d in before['trend']) + 2)
