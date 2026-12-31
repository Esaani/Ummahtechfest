from django.test import SimpleTestCase

from common.phone import normalise_phone, spreadsheet_phone


class PhoneTest(SimpleTestCase):
    def test_what_excel_and_people_type_becomes_one_form(self):
        for raw in (
            '+233 24 123 4567', '233241234567', '0241234567', '241234567', '233241234567.0',
            '00233241234567', "'+233241234567", '+233 (0) 24-123-4567', '2.33241234567E+11',
        ):
            self.assertEqual(normalise_phone(raw), ('+233241234567', True), raw)
        self.assertEqual(normalise_phone('+44 7911 123456'), ('+447911123456', True))

    def test_a_number_excel_rounded_is_left_empty_not_guessed(self):
        self.assertEqual(normalise_phone('2.33241E+11'), ('', False))
        self.assertEqual(normalise_phone('call me'), ('', False))
        self.assertEqual(normalise_phone(''), ('', True))

    def test_downloads_keep_the_whole_number(self):
        self.assertEqual(spreadsheet_phone('0241234567'), '+233 24 123 4567')
        self.assertEqual(spreadsheet_phone('+447911123456'), '+447 911123456')
        self.assertEqual(spreadsheet_phone('ext 12'), 'ext 12')
