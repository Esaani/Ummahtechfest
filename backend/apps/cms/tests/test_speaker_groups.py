from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.cms.models import FeaturedSpeaker, SpeakerGroup

User = get_user_model()


class SpeakerGroupAndSocialsTest(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.admin = User.objects.create_superuser(email='admin@example.com', password='SecurePass123!')

    def test_new_speaker_defaults_to_plain_speaker_group_with_no_links(self):
        speaker = FeaturedSpeaker.objects.create(name='Ada', role='Engineer')
        self.assertEqual(speaker.group, SpeakerGroup.SPEAKER)
        self.assertEqual((speaker.linkedin_url, speaker.x_url, speaker.instagram_url), ('', '', ''))

    def test_public_list_exposes_group_and_social_links(self):
        FeaturedSpeaker.objects.create(
            name='Ada', role='Engineer', group=SpeakerGroup.PANELIST,
            linkedin_url='https://linkedin.com/in/ada', x_url='https://x.com/ada',
        )
        res = self.client.get('/api/v1/cms/speakers/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        row = res.json()['data'][0]
        self.assertEqual(row['group'], 'panelist')
        self.assertEqual(row['linkedin_url'], 'https://linkedin.com/in/ada')
        self.assertEqual(row['x_url'], 'https://x.com/ada')
        self.assertEqual(row['instagram_url'], '')

    def test_admin_can_create_speaker_with_group_and_links(self):
        self.client.force_authenticate(self.admin)
        res = self.client.post(
            '/api/v1/cms/admin/speakers/',
            {
                'name': 'Bola', 'role': 'Host', 'group': 'moderator',
                'instagram_url': 'https://instagram.com/bola',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.content)
        speaker = FeaturedSpeaker.objects.get(name='Bola')
        self.assertEqual(speaker.group, SpeakerGroup.MODERATOR)
        self.assertEqual(speaker.instagram_url, 'https://instagram.com/bola')

    def test_admin_rejects_unknown_group(self):
        self.client.force_authenticate(self.admin)
        res = self.client.post(
            '/api/v1/cms/admin/speakers/',
            {'name': 'Bola', 'role': 'Host', 'group': 'vip'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_rejects_non_web_links(self):
        self.client.force_authenticate(self.admin)
        for bad in ('javascript:alert(1)', 'ftp://example.com/x'):
            res = self.client.post(
                '/api/v1/cms/admin/speakers/',
                {'name': 'Bola', 'role': 'Host', 'linkedin_url': bad},
                format='json',
            )
            self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST, bad)
        self.assertFalse(FeaturedSpeaker.objects.filter(name='Bola').exists())
