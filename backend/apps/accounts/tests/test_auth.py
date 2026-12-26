from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient


User = get_user_model()


class AuthAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.login_url = '/api/v1/auth/login/'
        self.me_url = '/api/v1/auth/me/'

    def test_login_and_me(self):
        User.objects.create_user(email='staff@example.com', password='SecurePass123!', first_name='Amina')
        response = self.client.post(self.login_url, {
            'email': 'staff@example.com', 'password': 'SecurePass123!', 'website': '',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['tokens']['access']}")
        me = self.client.get(self.me_url)
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data['data']['email'], 'staff@example.com')

    def test_login_invalid_credentials_generic(self):
        User.objects.create_user(email='user@example.com', password='SecurePass123!')
        response = self.client.post(self.login_url, {
            'email': 'user@example.com',
            'password': 'wrong-password',
            'website': '',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Incorrect password.', response.data['error']['details']['non_field_errors'])

    def test_login_unknown_email_same_error_shape(self):
        response = self.client.post(self.login_url, {
            'email': 'nobody@example.com',
            'password': 'SecurePass123!',
            'website': '',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Email address not registered.', response.data['error']['details']['non_field_errors'])

    def test_login_honeypot_rejected(self):
        response = self.client.post(self.login_url, {
            'email': 'nobody@example.com',
            'password': 'SecurePass123!',
            'website': 'filled-by-bot',
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
