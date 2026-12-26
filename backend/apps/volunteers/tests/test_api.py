from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.test.utils import override_settings
from rest_framework import status
from rest_framework.test import APIClient

from apps.volunteers.models import (
    VolunteerApplication,
    VolunteerApplicationStatus,
    VolunteerRole,
    VolunteerRoleCategory,
)

User = get_user_model()


@override_settings(
    CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}},
)
@override_settings(
    CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}},
)
class VolunteerAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()  # guests: no login
        self.role = VolunteerRole.objects.create(
            slug='photo',
            name='Photography Volunteer',
            category=VolunteerRoleCategory.CREATIVE_MEDIA,
            description='Photo coverage',
        )

    def _application_payload(self, email='applicant@example.com'):
        photo = SimpleUploadedFile('test.jpg', b'\xff\xd8\xff\xe0 img', content_type='image/jpeg')
        cv = SimpleUploadedFile('test.pdf', b'%PDF-1.4 pdf', content_type='application/pdf')
        return {
            'full_name': 'Ama Mensah',
            'email': email,
            'phone': '+233200000000',
            'city': 'Accra',
            'country': 'Ghana',
            'occupation': 'Student',
            'skills_summary': 'Photography and editing',
            'motivation': 'Give back to the community',
            'availability': '{"days": ["Friday", "Saturday"]}',
            'experience_years': 2,
            'code_of_conduct_accepted': True,
            'preferred_role_ids': [str(self.role.id)],
            'profile_photo': photo,
            'cv': cv,
        }

    def _apply(self, **kw):
        return self.client.post('/api/v1/volunteers/applications/', self._application_payload(**kw), format='multipart')

    def test_roles_list_query_count(self):
        VolunteerRole.objects.create(
            slug='video', name='Video', category=VolunteerRoleCategory.CREATIVE_MEDIA,
        )
        with self.assertNumQueries(1):
            response = self.client.get('/api/v1/volunteers/roles/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data['data']), 2)

    def test_guest_can_apply_without_an_account(self):
        response = self._apply(email='Applicant@Example.com')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.content)
        app = VolunteerApplication.objects.get()
        self.assertIsNone(app.user)
        self.assertEqual(app.email, 'applicant@example.com')
        self.assertEqual(app.applicant_name, 'Ama Mensah')
        self.assertTrue(app.status_token)
        # the private token must not be handed back to whoever submitted the form
        self.assertNotIn(app.status_token, response.content.decode())

    def test_duplicate_email_blocked(self):
        self._apply()
        response = self._apply(email='APPLICANT@example.com')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(VolunteerApplication.objects.count(), 1)

    def test_status_requires_the_private_token(self):
        self._apply()
        app = VolunteerApplication.objects.get()
        ok = self.client.get('/api/v1/volunteers/applications/status/', {'token': app.status_token})
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertEqual(ok.data['data']['status'], 'submitted')
        self.assertTrue(ok.data['meta']['can_withdraw'])
        for bad in ({}, {'token': 'nope'}, {'token': app.email}):
            r = self.client.get('/api/v1/volunteers/applications/status/', bad)
            self.assertEqual(r.status_code, status.HTTP_404_NOT_FOUND, bad)

    def test_withdraw_only_when_submitted_and_with_token(self):
        self._apply()
        app = VolunteerApplication.objects.get()
        denied = self.client.patch('/api/v1/volunteers/applications/status/', {'token': 'wrong'}, format='json')
        self.assertEqual(denied.status_code, status.HTTP_404_NOT_FOUND)
        withdraw = self.client.patch('/api/v1/volunteers/applications/status/', {'token': app.status_token}, format='json')
        self.assertEqual(withdraw.status_code, status.HTTP_200_OK)
        self.assertEqual(withdraw.data['data']['status'], 'withdrawn')
        self.assertFalse(withdraw.data['meta']['can_withdraw'])

    def test_cannot_withdraw_after_review_starts(self):
        self._apply()
        app = VolunteerApplication.objects.get()
        app.status = VolunteerApplicationStatus.UNDER_REVIEW
        app.save()
        response = self.client.patch('/api/v1/volunteers/applications/status/', {'token': app.status_token}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_apply_again_after_withdraw(self):
        self._apply()
        app = VolunteerApplication.objects.get()
        self.client.patch('/api/v1/volunteers/applications/status/', {'token': app.status_token}, format='json')
        self.assertEqual(self._apply().status_code, status.HTTP_400_BAD_REQUEST)

    def test_requires_name_and_valid_email(self):
        for bad in ({'email': 'nope'}, {'full_name': ''}):
            payload = self._application_payload()
            payload.update(bad)
            r = self.client.post('/api/v1/volunteers/applications/', payload, format='multipart')
            self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST, bad)

    def test_old_account_endpoints_are_gone(self):
        self.assertEqual(self.client.get('/api/v1/volunteers/applications/me/').status_code, 404)
        self.assertEqual(self.client.get('/api/v1/volunteers/applications/eligibility/').status_code, 404)
