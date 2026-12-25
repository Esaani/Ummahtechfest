from unittest import mock

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

NEWSLETTER_URL = '/api/v1/outreach/subscribe/'
HEADER = {'HTTP_X_TURNSTILE_TOKEN': 'tok'}


class TurnstileDisabledTests(TestCase):
    @override_settings(TURNSTILE_SECRET_KEY='')
    def test_no_secret_means_no_check(self):
        with mock.patch('common.turnstile.urlopen') as urlopen:
            res = APIClient().post(NEWSLETTER_URL, {'email': 'a@example.com'}, format='json')
        urlopen.assert_not_called()
        self.assertEqual(res.status_code, 201)


@override_settings(TURNSTILE_SECRET_KEY='secret', REST_FRAMEWORK={
    **__import__('django.conf', fromlist=['settings']).settings.REST_FRAMEWORK,
    'DEFAULT_THROTTLE_CLASSES': [],
})
class TurnstileEnabledTests(TestCase):
    def _post(self, **extra):
        return APIClient().post(NEWSLETTER_URL, {'email': 'a@example.com'}, format='json', **extra)

    def test_missing_token_rejected(self):
        res = self._post()
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()['error']['code'], 'CAPTCHA_FAILED')

    def test_invalid_token_rejected(self):
        with mock.patch('common.turnstile.verify_token', return_value=False):
            res = self._post(**HEADER)
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()['error']['code'], 'CAPTCHA_FAILED')

    def test_valid_token_passes_through(self):
        with mock.patch('common.turnstile.verify_token', return_value=True) as verify:
            res = self._post(**HEADER)
        verify.assert_called_once()
        self.assertNotEqual(res.json().get('error', {}).get('code'), 'CAPTCHA_FAILED')

    def test_cloudflare_unreachable_fails_closed(self):
        from urllib.error import URLError
        with mock.patch('common.turnstile.urlopen', side_effect=URLError('down')):
            res = self._post(**HEADER)
        self.assertEqual(res.json()['error']['code'], 'CAPTCHA_FAILED')

    def test_oversized_token_rejected_without_calling_cloudflare(self):
        with mock.patch('common.turnstile.urlopen') as urlopen:
            res = self._post(HTTP_X_TURNSTILE_TOKEN='x' * 5000)
        urlopen.assert_not_called()
        self.assertEqual(res.json()['error']['code'], 'CAPTCHA_FAILED')
