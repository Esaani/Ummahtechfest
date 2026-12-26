from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.registrations.models import PassFlow, PassType

User = get_user_model()


class RegistrationAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email='delegate@example.com', password='SecurePass123!')
        PassType.objects.create(slug='delegate', name='Delegate', flow=PassFlow.OPEN)
        PassType.objects.create(slug='policy', name='Policy', flow=PassFlow.APPROVAL)
        self.client.force_authenticate(user=User.objects.get(email='delegate@example.com'))



    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            email='admin@example.com',
            password='SecurePass123!',
        )
        self.client.force_authenticate(user=User.objects.get(email='admin@example.com'))

    def test_create_pass_generates_slug_from_name(self):
        r = self.client.post('/api/v1/registrations/admin/pass-types/', {
            'name': 'VIP Executive Pass',
            'description': 'Premium access',
            'flow': PassFlow.OPEN,
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r.data['data']['slug'], 'vip-executive-pass')

    def test_create_pass_slug_unique_on_collision(self):
        PassType.objects.create(slug='vip-executive-pass', name='Existing', flow=PassFlow.OPEN)
        r = self.client.post('/api/v1/registrations/admin/pass-types/', {
            'name': 'VIP Executive Pass',
            'flow': PassFlow.OPEN,
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r.data['data']['slug'], 'vip-executive-pass-1')


class RemovedLegacyEndpointsTest(TestCase):
    """The paid-pass and public account flow is gone; its URLs must not exist."""

    def test_legacy_pass_endpoints_are_gone(self):
        client = APIClient()
        for method, path in [
            ('get', '/api/v1/registrations/pass-types/'),
            ('get', '/api/v1/registrations/me/'),
            ('post', '/api/v1/registrations/open/'),
            ('post', '/api/v1/registrations/special-access/'),
            ('post', '/api/v1/payments/initialize/'),
        ]:
            response = getattr(client, method)(path)
            self.assertEqual(response.status_code, 404, path)
