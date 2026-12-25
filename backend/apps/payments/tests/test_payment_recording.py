"""Regression tests: a paid Paystack charge must end up recorded."""
import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.payments.models import Payment, PaymentPurpose, PaymentStatus
from apps.registrations.models import PassFlow, PassRegistration, PassRegistrationStatus, PassType

User = get_user_model()
SECRET = 'sk_test_probe'


def _post_webhook(reference, secret=SECRET):
    body = json.dumps({'event': 'charge.success', 'data': {'reference': reference, 'id': 4242}}).encode()
    sig = hmac.new(secret.encode(), body, hashlib.sha512).hexdigest()
    return APIClient().post(
        '/api/v1/payments/webhook/paystack/', data=body,
        content_type='application/json', HTTP_X_PAYSTACK_SIGNATURE=sig,
    )


@override_settings(PAYSTACK_SECRET_KEY=SECRET, PAYSTACK_WEBHOOK_SECRET=SECRET, DEFAULT_PAYMENT_PROVIDER='paystack')
class PaymentRecordingTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email='payer@example.com', password='SecurePass123!')
        pass_type = PassType.objects.create(slug='delegate', name='Delegate', flow=PassFlow.OPEN, price_ghs=750)
        self.reg = PassRegistration.objects.create(
            user=self.user, pass_type=pass_type, status=PassRegistrationStatus.PENDING_PAYMENT,
        )
        self.payment = Payment.objects.create(
            provider='paystack', purpose=PaymentPurpose.PASS_REGISTRATION, amount=Decimal('750'),
            email=self.user.email, user=self.user, pass_registration=self.reg, reference='utf_probe_ref',
        )

    def test_signed_webhook_records_payment_and_marks_registration_paid(self):
        r = _post_webhook(self.payment.reference)
        self.assertEqual(r.status_code, 200)
        self.payment.refresh_from_db()
        self.reg.refresh_from_db()
        self.assertEqual(self.payment.status, PaymentStatus.SUCCESS)
        self.assertEqual(self.reg.status, PassRegistrationStatus.PAID)

    @patch('apps.payments.services.send_email_task.delay', side_effect=ConnectionError('broker down'))
    def test_webhook_still_records_payment_when_notification_fails(self, _mock):
        _post_webhook(self.payment.reference)
        self.payment.refresh_from_db()
        self.reg.refresh_from_db()
        self.assertEqual(self.payment.status, PaymentStatus.SUCCESS)
        self.assertEqual(self.reg.status, PassRegistrationStatus.PAID)

    @patch('apps.payments.services.send_email_task.delay', side_effect=ConnectionError('broker down'))
    def test_verify_still_records_payment_when_notification_fails(self, _mock):
        client = APIClient()
        client.force_authenticate(user=self.user)
        with patch('apps.payments.providers.paystack.PaystackBackend.verify',
                   return_value={'status': 'success', 'provider_reference': '9', 'raw': {}}):
            client.get(f'/api/v1/payments/verify/{self.payment.reference}/')
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, PaymentStatus.SUCCESS)

    def test_unfinished_paystack_status_is_not_marked_failed(self):
        client = APIClient()
        client.force_authenticate(user=self.user)
        for provider_status in ('ongoing', 'pending', 'abandoned'):
            with patch('apps.payments.providers.paystack.PaystackBackend._request',
                       return_value={'status': True, 'data': {'status': provider_status, 'id': 1}}):
                client.get(f'/api/v1/payments/verify/{self.payment.reference}/')
            self.payment.refresh_from_db()
            self.assertEqual(self.payment.status, PaymentStatus.PENDING, provider_status)

    def test_failed_paystack_status_is_marked_failed(self):
        client = APIClient()
        client.force_authenticate(user=self.user)
        with patch('apps.payments.providers.paystack.PaystackBackend._request',
                   return_value={'status': True, 'data': {'status': 'failed', 'id': 1}}):
            client.get(f'/api/v1/payments/verify/{self.payment.reference}/')
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, PaymentStatus.FAILED)

    @override_settings(PAYSTACK_WEBHOOK_SECRET='a_different_secret')
    def test_webhook_signed_with_secret_key_is_accepted_even_if_webhook_secret_differs(self):
        # Paystack signs webhooks with the account secret key.
        r = _post_webhook(self.payment.reference, secret=SECRET)
        self.assertEqual(r.status_code, 200)
