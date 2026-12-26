from django.test import TestCase
from rest_framework.test import APIClient


class SignupClosedTest(TestCase):
    """Accounts are created only by invitation (staff invite accept); there is no public sign-up."""

    def setUp(self):
        self.client = APIClient()

    def test_public_signup_endpoints_do_not_exist(self):
        for path in (
            '/api/v1/auth/register/',
            '/api/v1/auth/signup/verify-email/send/',
            '/api/v1/auth/signup/verify-email/confirm/',
            '/api/v1/auth/signup/verify-email/resend/',
        ):
            r = self.client.post(path, {'email': 'new@example.com', 'password': 'SecurePass123!'}, format='json')
            self.assertEqual(r.status_code, 404, path)

    def test_participant_invites_are_gone(self):
        # Speakers and volunteers never get accounts on the staff portal
        for path in ('/api/v1/auth/participant-invite/accept/', '/api/v1/auth/admin/participants/invite/'):
            self.assertEqual(self.client.post(path, {}, format='json').status_code, 404, path)

    def test_invite_accept_and_login_still_routed(self):
        # Reachable (a bad payload is a 400, not a 404)
        self.assertEqual(self.client.post('/api/v1/auth/staff-invite/accept/', {}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/auth/login/', {}, format='json').status_code, 400)
