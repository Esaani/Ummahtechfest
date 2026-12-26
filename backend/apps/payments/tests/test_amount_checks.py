from decimal import Decimal

from django.test import TestCase

from apps.payments.models import Payment, PaymentPurpose
from apps.payments.services import provider_result_matches


class ProviderResultMatchesTest(TestCase):
    def make(self, amount='50.00', currency='GHS'):
        return Payment(amount=Decimal(amount), currency=currency, purpose=PaymentPurpose.DONATION)

    def test_matching_amount_and_currency(self):
        self.assertTrue(provider_result_matches(self.make(), 5000, 'GHS'))
        self.assertTrue(provider_result_matches(self.make(), '5000', 'ghs'))

    def test_wrong_amount_or_currency_is_rejected(self):
        self.assertFalse(provider_result_matches(self.make(), 100, 'GHS'))
        self.assertFalse(provider_result_matches(self.make(), 5000, 'USD'))
        self.assertFalse(provider_result_matches(self.make(), 'abc', 'GHS'))
