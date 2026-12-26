import re

from rest_framework import serializers

EMAIL_RE = re.compile(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
NAME_EXTRA_CHARS = " .,'’-"



def normalize_email(value):
    return value.lower().strip()


def validate_person_name(value, field_label='Name'):
    value = (value or '').strip()
    if len(value) < 2:
        raise serializers.ValidationError(f'{field_label} must be at least 2 characters.')
    if len(value) > 120:
        raise serializers.ValidationError(f'{field_label} is too long.')
    # Names: letters from any language plus spaces, dots, commas, apostrophes and hyphens. No digits or symbols.
    if any(not (ch.isalpha() or ch in NAME_EXTRA_CHARS) for ch in value) or sum(ch.isalpha() for ch in value) < 2:
        raise serializers.ValidationError(f'{field_label} can only contain letters, spaces, apostrophes and hyphens.')
    return value


def validate_email_field(value):
    from django.core.exceptions import ValidationError as DjangoValidationError
    from django.core.validators import validate_email

    value = normalize_email(value)
    try:
        if len(value) > 254 or '..' in value or not EMAIL_RE.match(value):
            raise DjangoValidationError('invalid')
        validate_email(value)
    except DjangoValidationError:
        raise serializers.ValidationError('Enter a valid email address.')
    return value


def validate_optional_url(value):
    from django.core.validators import URLValidator
    from django.core.exceptions import ValidationError as DjangoValidationError

    value = (value or '').strip()
    if not value:
        return ''
    if not value.startswith(('http://', 'https://')):
        value = f'https://{value}'
    if len(value) > 500:
        raise serializers.ValidationError('URL is too long.')
    try:
        URLValidator()(value)
    except DjangoValidationError:
        raise serializers.ValidationError('Enter a valid URL or leave this field empty.')
    return value
