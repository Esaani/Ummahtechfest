from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from apps.cms.models import MediaAsset


class PrivateMediaTest(TestCase):
    def test_private_applicant_files_are_not_served_publicly_and_are_renamed(self):
        asset = MediaAsset.objects.create(
            folder='volunteer-applications/cvs', is_private=True,
            file=SimpleUploadedFile('my cv.pdf', b'%PDF-1.4 x', content_type='application/pdf'),
        )
        self.assertNotIn('my cv', asset.file.name)
        self.assertTrue(asset.file.name.endswith('.pdf'))
        r = self.client.get(f'/media/{asset.file.name}')
        self.assertEqual(r.status_code, 404)

    def test_public_assets_are_served_with_nosniff_and_html_is_a_download(self):
        asset = MediaAsset.objects.create(
            folder='general', is_private=False,
            file=SimpleUploadedFile('page.html', b'<script>1</script>', content_type='text/html'),
        )
        r = self.client.get(f'/media/{asset.file.name}')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(r['Content-Disposition'], 'attachment')
        self.assertEqual(r['Content-Type'], 'application/octet-stream')
