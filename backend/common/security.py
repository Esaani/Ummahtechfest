"""Honeypot and anti-abuse helpers for public forms."""

import logging
import re

from rest_framework import serializers

logger = logging.getLogger('ummah_tech_fest')
security_logger = logging.getLogger('security')

# Must stay empty; bots often fill hidden fields named like these.
HONEYPOT_FIELD = 'website'


# Public forms never need HTML or script in any field.
MARKUP_RE = re.compile(r'<\s*/?\s*[a-zA-Z!?]|javascript\s*:|data\s*:\s*text/html', re.IGNORECASE)
CONTROL_CHARS_RE = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]')
UNCHECKED_FIELD_HINTS = ('password', 'token', 'otp')  # secrets may legitimately contain any character


def reject_unsafe_text(attrs):
    """Raise a field-keyed ValidationError for markup/script or control characters in any text field."""
    errors = {}
    for key, value in attrs.items():
        if not isinstance(value, str) or any(h in key.lower() for h in UNCHECKED_FIELD_HINTS):
            continue
        if MARKUP_RE.search(value):
            errors[key] = ['Remove HTML or script from this field.']
        elif CONTROL_CHARS_RE.search(value):
            errors[key] = ['This field contains invalid characters.']
    if errors:
        raise serializers.ValidationError(errors)


def _log_honeypot_trigger(request, value):
    """Record honeypot trips for monitoring; do not log the submitted value (may be PII)."""
    path = getattr(request, 'path', '') if request else ''
    user = getattr(request, 'user', None) if request else None
    user_id = getattr(user, 'id', None) if user and getattr(user, 'is_authenticated', False) else None
    security_logger.warning(
        'honeypot_triggered path=%s user_id=%s value_len=%s',
        path,
        user_id or '-',
        len(str(value).strip()),
    )
    logger.info('honeypot_triggered path=%s user_id=%s', path, user_id or '-')


class HoneypotSerializerMixin:
    """Reject requests when the honeypot field is filled."""

    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate(self, attrs):
        raw = self.initial_data.get(HONEYPOT_FIELD, '')
        if raw and str(raw).strip():
            _log_honeypot_trigger(self.context.get('request'), raw)
            raise serializers.ValidationError({HONEYPOT_FIELD: ['Invalid submission.']})
        attrs.pop(HONEYPOT_FIELD, None)
        reject_unsafe_text(attrs)
        return super().validate(attrs)


def check_honeypot(data, request=None):
    """Validate honeypot from plain dict (e.g. request.data)."""
    raw = (data.get(HONEYPOT_FIELD) or '').strip()
    if raw:
        _log_honeypot_trigger(request, raw)
        raise serializers.ValidationError({HONEYPOT_FIELD: ['Invalid submission.']})
