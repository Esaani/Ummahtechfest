from django.core import mail
from django.test import TestCase, override_settings

from common.email_service import EMAIL_TEMPLATES, personalise_context, send_templated_email

SAMPLE = {
    'sponsor_inquiry_received': {'full_name': 'Amina Yusuf', 'company_name': 'Acme Ltd', 'interest': 'Media'},
    'speaker_application_received': {'full_name': 'Amina Yusuf', 'session_title': 'Ethical AI in Practice', 'track': 'Ethical AI'},
    'volunteer_application_received': {'first_name': 'Amina', 'pathway_name': 'Ushers', 'status_token': 'tok123'},
    'ticket_waitlist_received': {'full_name': 'Amina Yusuf', 'attendance_mode': 'In person'},
    'volunteer_announcement': {'first_name': 'Amina', 'announcement_title': 'Briefing', 'announcement_body': 'Meet at 8.'},
    'password_reset': {'first_name': 'Amina', 'reset_url': 'https://x/reset', 'expiry_hours': 1},
    'submission_status_updated': {'name': 'Amina Yusuf', 'submission_type': 'Speaker Application', 'status_label': 'Accepted'},
    'donation_received': {'donor_name': 'Amina Yusuf', 'amount': '50.00', 'currency': 'GHS'},
    'participant_invite_speaker': {'recipient_name': 'Amina', 'invite_url': 'https://x/invite'},
    'participant_invite_volunteer': {'recipient_name': 'Amina', 'invite_url': 'https://x/invite'},
    'otp_signup': {'first_name': 'Amina', 'otp_code': '123456'},
    'welcome': {'first_name': 'Amina'},
    'staff_invite': {'recipient_name': 'Amina', 'invite_url': 'https://x/invite'},
    'pass_registration_received': {'first_name': 'Amina', 'pass_name': 'General'},
    'pass_payment_received': {'first_name': 'Amina', 'pass_name': 'General', 'reference': 'R1'},
    'withdrawal_request_pending': {'first_name': 'Amina', 'amount': '10', 'admin_url': 'https://x/a'},
    'waitlist_confirm_request': {'full_name': 'Amina Yusuf', 'event_name': 'Fest', 'rsvp_token': 't'},
}


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class EmailPersonalisationTest(TestCase):
    def test_every_email_greets_the_recipient_in_html_and_text(self):
        self.assertEqual(set(SAMPLE), set(EMAIL_TEMPLATES))
        for key, context in SAMPLE.items():
            mail.outbox.clear()
            send_templated_email(key, 'amina@example.com', context)
            msg = mail.outbox[0]
            html = msg.alternatives[0][0]
            self.assertIn('Assalamu Alaikum Amina', msg.body, f'{key} text')
            self.assertIn('Assalamu Alaikum Amina', html, f'{key} html')
            self.assertNotIn('there,', msg.body, key)

    def test_name_is_found_under_any_key_and_falls_back_to_the_address(self):
        self.assertEqual(personalise_context('welcome', 'a@x.com', {'full_name': 'Amina Yusuf'})['first_name'], 'Amina')
        self.assertEqual(personalise_context('welcome', 'a@x.com', {'name': ' Bilal  Musa '})['first_name'], 'Bilal')
        self.assertEqual(personalise_context('welcome', 'zainab.k@x.com', {})['first_name'], 'zainab.k')

    def test_details_from_the_submission_appear(self):
        send_templated_email('speaker_application_received', 'a@x.com', SAMPLE['speaker_application_received'])
        self.assertIn('Ethical AI in Practice', mail.outbox[-1].body)
        send_templated_email('ticket_waitlist_received', 'a@x.com', SAMPLE['ticket_waitlist_received'])
        self.assertIn('in person', mail.outbox[-1].body)
        send_templated_email('volunteer_application_received', 'a@x.com', SAMPLE['volunteer_application_received'])
        self.assertIn('/volunteer/status?token=tok123', mail.outbox[-1].body)
        self.assertIn('Ushers', mail.outbox[-1].body)

    def test_no_email_points_at_the_removed_dashboard_or_old_year(self):
        for key, meta in EMAIL_TEMPLATES.items():
            if key not in SAMPLE:
                continue
            send_templated_email(key, 'a@x.com', SAMPLE[key])
            msg = mail.outbox[-1]
            for text in (msg.body, msg.alternatives[0][0]):
                self.assertNotIn('/dashboard', text, key)
                self.assertNotIn('Ghana 2026', text, key)

    def test_status_emails_say_the_right_thing_for_each_status(self):
        base = {'name': 'Amina Yusuf', 'submission_type': 'Sponsorship Inquiry'}
        send_templated_email('submission_status_updated', 'a@x.com', {**base, 'status_label': 'Contacted'})
        self.assertNotIn("aren't able to move forward", mail.outbox[-1].body)
        self.assertIn('Contacted', mail.outbox[-1].body)
        send_templated_email('submission_status_updated', 'a@x.com', {**base, 'status_label': 'Rejected'})
        self.assertIn("aren't able to move forward", mail.outbox[-1].body)
        send_templated_email('submission_status_updated', 'a@x.com', {
            'name': 'Amina Yusuf', 'submission_type': 'Volunteer Application', 'status_label': 'Accepted',
            'role_name': 'Ushers', 'action_url': 'https://x/volunteer/status?token=t'})
        self.assertIn('as Ushers', mail.outbox[-1].body)

    def test_staff_invite_names_the_inviter_and_role(self):
        send_templated_email('staff_invite', 'a@x.com', {
            'invite_url': 'https://x/i', 'invited_by_name': 'Ishmaila A', 'admin_role_label': 'Editor', 'expiry_hours': 72})
        body = mail.outbox[-1].body
        self.assertIn('Ishmaila A has added you', body)
        self.assertIn('as Editor', body)

    def test_subjects_use_the_recipient_name(self):
        send_templated_email('speaker_application_received', 'a@x.com', SAMPLE['speaker_application_received'])
        self.assertEqual(mail.outbox[-1].subject, 'Amina, we received your speaker application')
        send_templated_email('submission_status_updated', 'a@x.com', SAMPLE['submission_status_updated'])
        self.assertEqual(mail.outbox[-1].subject, 'Amina, an update on your speaker application')
        for key in EMAIL_TEMPLATES:  # every email, so a new one cannot be added impersonal
            send_templated_email(key, 'a@x.com', SAMPLE[key])
            self.assertTrue(mail.outbox[-1].subject.startswith('Amina, '), key)
