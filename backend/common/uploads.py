"""Upload checks for public forms: extension allowlist plus file-signature (magic byte) sniffing.

The client-sent content type and filename are untrusted, so the leading bytes must match the extension.
SVG, HTML and anything else that a browser could execute are never accepted.
"""

from rest_framework import serializers

_ZIP = b'PK\x03\x04'
_OLE = b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1'

DOCUMENT_SIGNATURES = {
    '.pdf': (b'%PDF-',),
    '.docx': (_ZIP,),
    '.odt': (_ZIP,),
    '.doc': (_OLE,),
}
IMAGE_SIGNATURES = {
    '.jpg': (b'\xff\xd8\xff',),
    '.jpeg': (b'\xff\xd8\xff',),
    '.png': (b'\x89PNG\r\n\x1a\n',),
    '.webp': (b'RIFF',),
}


def _extension(name):
    name = (name or '').lower()
    return name[name.rfind('.'):] if '.' in name else ''


def validate_upload(upload, *, signatures, max_bytes, label, allowed_text):
    if upload.size > max_bytes:
        raise serializers.ValidationError(f'{label} must be {max_bytes // (1024 * 1024)}MB or smaller.')
    ext = _extension(getattr(upload, 'name', ''))
    if ext not in signatures:
        raise serializers.ValidationError(f'{label} must be {allowed_text}.')
    head = upload.read(16)
    upload.seek(0)
    if not any(head.startswith(sig) for sig in signatures[ext]):
        raise serializers.ValidationError(f'{label} must be {allowed_text}.')
    if ext == '.webp' and head[8:12] != b'WEBP':
        raise serializers.ValidationError(f'{label} must be {allowed_text}.')
    return upload


def validate_cv_upload(upload):
    return validate_upload(
        upload, signatures=DOCUMENT_SIGNATURES, max_bytes=10 * 1024 * 1024,
        label='CV', allowed_text='a PDF or Word document',
    )


def validate_photo_upload(upload, label='Profile photo'):
    return validate_upload(
        upload, signatures=IMAGE_SIGNATURES, max_bytes=5 * 1024 * 1024,
        label=label, allowed_text='a JPG, PNG or WebP image',
    )
