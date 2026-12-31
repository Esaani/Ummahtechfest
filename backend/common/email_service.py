import logging

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string

logger = logging.getLogger('ummah_tech_fest')

EMAIL_TEMPLATES = {
    'otp_signup': {
        'subject': 'Your Ummah Tech Fest verification code',
        'template': 'emails/otp_signup.html',
    },
    'welcome': {
        'subject': 'Assalamu Alaikum — Welcome to Ummah Tech Fest',
        'template': 'emails/welcome.html',
    },
    'sponsor_inquiry_received': {
        'subject': '{first_name}, we received your partnership enquiry',
        'template': 'emails/sponsor_inquiry_received.html',
    },
    'speaker_application_received': {
        'subject': '{first_name}, we received your speaker application',
        'template': 'emails/speaker_application_received.html',
    },
    'volunteer_application_received': {
        'subject': '{first_name}, we received your volunteer application',
        'template': 'emails/volunteer_application_received.html',
    },
    'pass_registration_received': {
        'subject': 'Your pass registration was received',
        'template': 'emails/pass_registration_received.html',
    },
    'ticket_waitlist_received': {
        'subject': '{first_name}, your free seat is reserved',
        'template': 'emails/ticket_waitlist_received.html',
    },
    'waitlist_confirm_request': {
        'subject': '{first_name}, will you be joining us?',
        'template': 'emails/waitlist_confirm_request.html',
    },
    'password_reset': {
        'subject': 'Reset your Ummah Tech Fest password',
        'template': 'emails/password_reset.html',
    },
    'staff_invite': {
        'subject': 'You are invited to the Ummah Tech Fest admin portal',
        'template': 'emails/staff_invite.html',
    },
    'participant_invite_speaker': {
        'subject': 'You are invited to speak at Ummah Tech Fest',
        'template': 'emails/participant_invite_speaker.html',
    },
    'participant_invite_volunteer': {
        'subject': 'You are invited to volunteer at Ummah Tech Fest',
        'template': 'emails/participant_invite_volunteer.html',
    },
    'submission_status_updated': {
        'subject': '{first_name}, an update on your {submission_type_lower}',
        'template': 'emails/submission_status_updated.html',
    },
    'pass_payment_received': {
        'subject': 'Your Ummah Tech Fest pass payment is confirmed',
        'template': 'emails/pass_payment_received.html',
    },
    'donation_received': {
        'subject': 'Thank you for supporting Ummah Tech Fest, {first_name}',
        'template': 'emails/donation_received.html',
    },
    'withdrawal_request_pending': {
        'subject': 'New withdrawal request awaiting approval',
        'template': 'emails/withdrawal_request_pending.html',
    },
}


def _site_context():
    return {
        'site_name': getattr(settings, 'SITE_NAME', 'Ummah Tech Fest'),
        'site_url': getattr(settings, 'SITE_URL', '') or 'https://ummahtechfest.com',
        'logo_url': getattr(
            settings,
            'EMAIL_LOGO_URL',
            'https://ummahtechfest.com/assets/images/Ummah-tech-Fest-logo.png',
        ),
        'support_email': getattr(settings, 'SUPPORT_EMAIL', settings.DEFAULT_FROM_EMAIL),
    }


NAME_KEYS = ('first_name', 'name', 'full_name', 'recipient_name', 'donor_name')
# Emails that are addressed to a person and must greet them by name.
NAMED_TEMPLATES = frozenset({
    'welcome', 'sponsor_inquiry_received', 'speaker_application_received',
    'volunteer_application_received', 'ticket_waitlist_received', 'password_reset',
    'submission_status_updated', 'donation_received',
    'participant_invite_speaker', 'participant_invite_volunteer', 'waitlist_confirm_request',
})


class _SafeDict(dict):
    def __missing__(self, key):
        return ''


def _first_name(value):
    value = (value or '').strip()
    if '@' in value:  # an address was stored where a name should be
        value = value.split('@')[0]
    return value.split()[0] if value else ''


STATUS_OUTCOMES = {
    'accepted': 'accepted', 'converted': 'accepted', 'confirmed': 'accepted',
    'rejected': 'declined',
    'interview': 'interview',
    'under review': 'in_progress', 'submitted': 'in_progress', 'new': 'in_progress', 'contacted': 'in_progress',
}


def personalise_context(template_key, to_email, context):
    """Make sure every email can greet its recipient.

    Callers name the person differently (first_name, name, full_name, recipient_name, donor_name).
    This picks the first one that is filled in and exposes it as first_name and full_name.
    If nothing is available the greeting falls back to the part of the address before the @,
    never a blank or a generic "there", and the gap is logged so it can be fixed at the source.
    """
    ctx = dict(context or {})
    found = ''
    for key in NAME_KEYS:
        found = _first_name(ctx.get(key))
        if found:
            break
    if not found and template_key in NAMED_TEMPLATES:
        logger.warning('email_without_recipient_name template=%s', template_key)
        found = (to_email or '').split('@')[0]
    if template_key == 'submission_status_updated' and not ctx.get('outcome'):
        ctx['outcome'] = STATUS_OUTCOMES.get(str(ctx.get('status_label', '')).strip().lower(), 'update')
    if found:
        ctx['first_name'] = found
        if not (ctx.get('full_name') or '').strip():
            ctx['full_name'] = (ctx.get('name') or ctx.get('recipient_name') or ctx.get('donor_name') or found).strip()
    return ctx


def send_templated_email(template_key, to_email, context=None):
    """Render and send email synchronously (used by Celery task)."""
    meta = EMAIL_TEMPLATES.get(template_key)
    if not meta:
        logger.error('unknown_email_template key=%s', template_key)
        return False

    ctx = {**_site_context(), **personalise_context(template_key, to_email, context)}
    html_body = render_to_string(meta['template'], ctx)
    text_body = render_to_string(
        meta['template'].replace('.html', '.txt'),
        ctx,
    )

    subject = meta['subject'].format_map(_SafeDict({
        'first_name': ctx.get('first_name', ''),
        'submission_type_lower': str(ctx.get('submission_type') or 'application').lower(),
    })).replace(' ,', ',').strip()
    msg = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to_email],
    )
    msg.attach_alternative(html_body, 'text/html')
    try:
        msg.send(fail_silently=False)
    except Exception:
        logger.exception(
            'email_send_failed template=%s to=%s host=%s port=%s tls=%s ssl=%s',
            template_key,
            to_email,
            settings.EMAIL_HOST,
            settings.EMAIL_PORT,
            settings.EMAIL_USE_TLS,
            getattr(settings, 'EMAIL_USE_SSL', False),
        )
        raise
    logger.info('email_sent template=%s to=%s', template_key, to_email)
    return True
