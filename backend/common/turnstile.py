"""Cloudflare Turnstile verification for public forms.

The frontend sends the widget token in the ``X-Turnstile-Token`` header, so no
serializer needs to change. Verification is skipped entirely when
``TURNSTILE_SECRET_KEY`` is empty (local dev, tests), and enforced as soon as a
secret is configured.
"""
import json
import logging
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings
from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.permissions import BasePermission

logger = logging.getLogger('ummah_tech_fest')

SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
TOKEN_HEADER = 'HTTP_X_TURNSTILE_TOKEN'
MAX_TOKEN_LENGTH = 2048


class TurnstileFailed(APIException):
    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = 'Please complete the verification and try again.'
    default_code = 'turnstile_failed'


def turnstile_enabled():
    return bool(getattr(settings, 'TURNSTILE_SECRET_KEY', ''))


def _client_ip(request):
    forwarded = [a.strip() for a in request.META.get('HTTP_X_FORWARDED_FOR', '').split(',') if a.strip()]
    proxies = settings.REST_FRAMEWORK.get('NUM_PROXIES')
    if forwarded and proxies:
        # Trust only what our own proxies appended, never the client-supplied start of the header
        return forwarded[-proxies] if len(forwarded) >= proxies else forwarded[0]
    return request.META.get('REMOTE_ADDR', '')


def verify_token(token, remote_ip=''):
    """Return True when Cloudflare confirms the token. Fails closed on errors."""
    data = {'secret': settings.TURNSTILE_SECRET_KEY, 'response': token}
    if remote_ip:
        data['remoteip'] = remote_ip
    req = Request(
        SITEVERIFY_URL,
        data=urlencode(data).encode(),
        headers={'Content-Type': 'application/x-www-form-urlencoded'},
        method='POST',
    )
    try:
        with urlopen(req, timeout=5) as resp:  # noqa: S310 - fixed https URL
            body = json.loads(resp.read().decode())
    except (URLError, TimeoutError, ValueError):
        logger.warning('turnstile_verify_unreachable', exc_info=True)
        return False
    if not body.get('success'):
        logger.info('turnstile_rejected codes=%s', body.get('error-codes'))
    return bool(body.get('success'))


class RequireTurnstile(BasePermission):
    """DRF permission: the request must carry a valid Turnstile token."""

    def has_permission(self, request, view):
        if not turnstile_enabled():
            return True
        token = request.META.get(TOKEN_HEADER, '').strip()
        if not token or len(token) > MAX_TOKEN_LENGTH:
            raise TurnstileFailed()
        if not verify_token(token, _client_ip(request)):
            raise TurnstileFailed()
        return True
