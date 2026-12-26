from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

User = get_user_model()


class OutreachAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.speaker_payload = {
            'full_name': 'Amina Asante',
            'email': 'amina@example.com',
            'professional_title': 'Lead Engineer',
            'occupation': 'Software Engineer',
            'role': 'Lead Speaker',
            'organization': 'EthioChain',
            'bio': 'Building ethical fintech across East Africa with a focus on community impact.',
            'linkedin_url': 'https://linkedin.com/in/amina',
            'twitter_handle': '@amina',
            'session_title': 'Trust Layers in Ummah Fintech',
            'track': 'ummah_fintech',
            'session_format': 'keynote',
            'abstract': (
                'A deep dive into compliance-aware product design for Muslim-majority markets, '
                'covering architecture, governance, and go-to-market patterns.'
            ),
            'key_takeaways': '1. Risk\n2. Trust\n3. Scale',
        }
        self.admin = User.objects.create_superuser(
            email='admin@ummahtechfest.com',
            password='adminpass123',
        )

    def test_outreach_options(self):
        r = self.client.get('/api/v1/outreach/options/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertGreater(len(r.data['data']['speaker_tracks']), 0)
        self.assertGreater(len(r.data['data']['sponsor_tiers']), 0)
        self.assertGreater(len(r.data['data']['ticket_waitlist_tiers']), 0)

    def test_sponsor_inquiry_create(self):
        r = self.client.post('/api/v1/outreach/sponsor-inquiries/', {
            'full_name': 'Kwame Bello',
            'company_name': 'Accra Ventures',
            'email': 'kwame@acme.com',
            'tier_interest': 'financial',
            'requirements': 'Booth near main stage.',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r.data['data']['status'], 'new')

    def test_sponsor_inquiry_honeypot_rejected(self):
        r = self.client.post('/api/v1/outreach/sponsor-inquiries/', {
            'full_name': 'Bot',
            'company_name': 'Spam Co',
            'email': 'bot@spam.com',
            'tier_interest': 'gold',
            'website': 'http://spam.example',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)

    def test_speaker_application_guest_can_apply_with_email_only(self):
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {**self.speaker_payload, 'profile_photo': photo, 'cv': cv}
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.content)
        from apps.outreach.models import SpeakerApplication
        app = SpeakerApplication.objects.get()
        self.assertIsNone(app.user)
        self.assertEqual(app.email, self.speaker_payload['email'].lower())
        again = {
            **self.speaker_payload,
            'profile_photo': SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg'),
            'cv': SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf'),
        }
        r2 = self.client.post('/api/v1/outreach/speaker-applications/', again, format='multipart')
        self.assertEqual(r2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(SpeakerApplication.objects.count(), 1)

    def test_speaker_application_create_authenticated(self):
        applicant = User.objects.create_user(email='speaker@example.com', password='SecurePass123!')
        self.client.force_authenticate(user=User.objects.get(email='speaker@example.com'))
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {**self.speaker_payload, 'profile_photo': photo, 'cv': cv}
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r.data['data']['status'], 'submitted')

    def _login_speaker_applicant(self, email='amina@example.com'):
        User.objects.create_user(email=email, password='SecurePass123!')
        self.client.force_authenticate(user=User.objects.get(email=email))

    def test_speaker_short_abstract_rejected(self):
        self._login_speaker_applicant()
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {**self.speaker_payload, 'abstract': 'Too short.', 'profile_photo': photo, 'cv': cv}
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)

    def test_speaker_application_honeypot_rejected(self):
        self._login_speaker_applicant('honeypot@example.com')
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {**self.speaker_payload, 'email': 'honeypot@example.com', 'website': 'bot-filled', 'profile_photo': photo, 'cv': cv}
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(r.data['error']['code'], 'VALIDATION_ERROR')
        self.assertIn('website', r.data['error']['details'])

    def test_speaker_invalid_linkedin_rejected(self):
        self._login_speaker_applicant('linkedin@example.com')
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {
            **self.speaker_payload,
            'email': 'linkedin@example.com',
            'linkedin_url': 'not a valid url',
            'profile_photo': photo,
            'cv': cv,
        }
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('linkedin_url', r.data['error']['details'])

    def test_speaker_duplicate_application_blocked(self):
        self._login_speaker_applicant()
        photo = SimpleUploadedFile('headshot.jpg', b'\xff\xd8\xff\xe0 jpeg', content_type='image/jpeg')
        cv = SimpleUploadedFile('cv.pdf', b'%PDF-1.4 test', content_type='application/pdf')
        payload = {**self.speaker_payload, 'profile_photo': photo, 'cv': cv}
        self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        r = self.client.post('/api/v1/outreach/speaker-applications/', payload, format='multipart')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(r.data['error']['code'], 'APPLICATION_EXISTS')

    def test_ticket_waitlist_create(self):
        r = self.client.post('/api/v1/outreach/ticket-waitlist/', {
            'full_name': 'Fatima Ali',
            'email': 'fatima@example.com',
            'tier_interest': 'early_bird',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r.data['data']['status'], 'new')

    def test_free_seat_registration_stores_attendee_details(self):
        r = self.client.post('/api/v1/outreach/ticket-waitlist/', {
            'full_name': 'Kojo Mensah',
            'email': 'kojo@example.com',
            'phone': '+233 24 086 3405',
            'attendee_type': 'student',
            'attendance_mode': 'online',
            'organisation': 'University of Ghana',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.content)
        from apps.outreach.models import TicketWaitlist
        entry = TicketWaitlist.objects.get(email='kojo@example.com')
        self.assertEqual(entry.attendee_type, 'student')
        self.assertEqual(entry.attendance_mode, 'online')
        self.assertEqual(entry.organisation, 'University of Ghana')
        self.assertEqual(entry.phone, '+233 24 086 3405')

    def test_free_seat_registration_defaults_to_in_person_and_details_optional(self):
        r = self.client.post('/api/v1/outreach/ticket-waitlist/', {
            'full_name': 'Ama Boateng', 'email': 'ama@example.com',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.content)
        from apps.outreach.models import TicketWaitlist
        self.assertEqual(TicketWaitlist.objects.get(email='ama@example.com').attendance_mode, 'in_person')

    def test_free_seat_registration_rejects_bad_phone_type_and_mode(self):
        base = {'full_name': 'Ama Boateng', 'email': 'ama2@example.com'}
        for extra in ({'phone': 'call me maybe'}, {'attendee_type': 'vip'}, {'attendance_mode': 'teleport'}):
            r = self.client.post('/api/v1/outreach/ticket-waitlist/', {**base, **extra}, format='json')
            self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST, extra)

    def test_ticket_waitlist_honeypot_rejected(self):
        r = self.client.post('/api/v1/outreach/ticket-waitlist/', {
            'full_name': 'Bot User',
            'email': 'bot@spam.com',
            'website': 'http://spam.example',
        }, format='json')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)

    def test_ticket_waitlist_duplicate_email(self):
        payload = {'full_name': 'Fatima Ali', 'email': 'fatima@example.com'}
        self.client.post('/api/v1/outreach/ticket-waitlist/', payload, format='json')
        r = self.client.post('/api/v1/outreach/ticket-waitlist/', payload, format='json')
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_sponsor_inquiries_requires_superuser(self):
        r = self.client.get('/api/v1/outreach/admin/sponsor-inquiries/')
        self.assertEqual(r.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_admin_sponsor_inquiries_list(self):
        self.client.post('/api/v1/outreach/sponsor-inquiries/', {
            'full_name': 'Test',
            'company_name': 'Co',
            'email': 'test@co.com',
            'tier_interest': 'media',
        }, format='json')
        self.client.force_authenticate(user=self.admin)
        r = self.client.get('/api/v1/outreach/admin/sponsor-inquiries/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data['data']), 1)

    def test_old_tier_inquiries_still_listed_with_a_label(self):
        from apps.outreach.models import SponsorInquiry
        SponsorInquiry.objects.create(full_name='Old', company_name='Legacy Co', email='old@co.com', tier_interest='gold')
        self.client.force_authenticate(user=self.admin)
        r = self.client.get('/api/v1/outreach/admin/sponsor-inquiries/')
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertTrue(r.data['data'][0]['tier_interest_label'])

    def test_admin_update_sponsor_status(self):
        create = self.client.post('/api/v1/outreach/sponsor-inquiries/', {
            'full_name': 'Test',
            'company_name': 'Co',
            'email': 'status@co.com',
            'tier_interest': 'media',
        }, format='json')
        inquiry_id = create.data['data']['id']
        self.client.force_authenticate(user=self.admin)
        
        with patch('apps.outreach.admin_views.send_templated_email') as mock_send:
            r = self.client.patch(
                f'/api/v1/outreach/admin/sponsor-inquiries/{inquiry_id}/',
                {'status': 'contacted', 'status_note': 'Test note'},
                format='json',
            )
            self.assertEqual(r.status_code, status.HTTP_200_OK)
            self.assertEqual(r.data['data']['status'], 'contacted')
            mock_send.assert_called_once_with(
                'submission_status_updated',
                'status@co.com',
                {
                    'name': 'Test',
                    'submission_type': 'Sponsorship Inquiry',
                    'status_label': 'Contacted',
                    'message': 'Test note',
                },
            )


class PublicInputHardeningTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    """Public forms refuse markup, symbols in names and malformed emails."""

    def post_sponsor(self, **over):
        data = {
            'full_name': 'Ada Lovelace', 'company_name': 'Analytical Engines', 'email': 'ada@example.com',
            'tier_interest': 'financial', 'requirements': '',
        }
        data.update(over)
        return self.client.post('/api/v1/outreach/sponsor-inquiries/', data, format='json')

    def test_markup_is_rejected_in_text_fields(self):
        for field, value in [('company_name', '<script>alert(1)</script>'), ('requirements', 'hi <img src=x onerror=a()>'),
                             ('requirements', 'click javascript:alert(1)')]:
            r = self.post_sponsor(**{field: value})
            self.assertEqual(r.status_code, 400, (field, value))

    def test_names_must_be_names(self):
        for bad in ['12345', 'Ada <b>', 'Ada; DROP TABLE', 'A', '!!!']:
            self.assertEqual(self.post_sponsor(full_name=bad).status_code, 400, bad)
        for good in ["Ama Serwaa", "Ibn Al-Hassan", "Zoë O'Neil", "Ngũgĩ wa Thiong'o"]:
            self.assertEqual(self.post_sponsor(full_name=good, email=f'{abs(hash(good))}@example.com').status_code, 201, good)

    def test_malformed_emails_are_rejected(self):
        for bad in ['a..b@example.com', 'x@y', 'no at.com', 'a@b.c' + 'o' * 260]:
            self.assertEqual(self.post_sponsor(email=bad).status_code, 400, bad)


class UploadSignatureTest(TestCase):
    """Uploads must really be what their name and content type claim."""

    def check(self, upload, validator):
        from rest_framework import serializers
        try:
            validator(upload)
        except serializers.ValidationError:
            return False
        return True

    def test_documents_and_images(self):
        from common.uploads import validate_cv_upload, validate_photo_upload
        ok_pdf = SimpleUploadedFile('cv.pdf', b'%PDF-1.7 hello', content_type='application/pdf')
        html_as_pdf = SimpleUploadedFile('cv.pdf', b'<html><script>alert(1)</script>', content_type='application/pdf')
        exe = SimpleUploadedFile('cv.exe', b'MZ\x90', content_type='application/pdf')
        svg = SimpleUploadedFile('me.svg', b'<svg onload=alert(1)>', content_type='image/png')
        html_as_png = SimpleUploadedFile('me.png', b'<html>', content_type='image/png')
        ok_png = SimpleUploadedFile('me.png', b'\x89PNG\r\n\x1a\n....', content_type='image/png')
        ok_webp = SimpleUploadedFile('me.webp', b'RIFF\x00\x00\x00\x00WEBPVP8 ', content_type='image/webp')
        self.assertTrue(self.check(ok_pdf, validate_cv_upload))
        for bad in (html_as_pdf, exe):
            self.assertFalse(self.check(bad, validate_cv_upload), bad.name)
        for bad in (svg, html_as_png):
            self.assertFalse(self.check(bad, validate_photo_upload), bad.name)
        self.assertTrue(self.check(ok_png, validate_photo_upload))
        self.assertTrue(self.check(ok_webp, validate_photo_upload))
