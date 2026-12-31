from django.conf import settings
from django.db import models

from common.models import BaseModel


class SponsorInterest(models.TextChoices):
    """What a partner wants to talk about (replaces the old Silver/Gold/Diamond tiers on the public form)."""

    COMMUNITY_PARTNER = 'community_partner', 'Community Partner'
    FINANCIAL = 'financial', 'Financial sponsorship'
    IN_KIND = 'in_kind', 'In-kind support (venue, food, equipment)'
    MEDIA = 'media', 'Media partner'
    OTHER = 'other', 'Something else'


class SponsorTierInterest(models.TextChoices):
    """Legacy tier values: only kept so older inquiries still show a readable label."""
    DIAMOND = 'diamond', 'Diamond Partner'
    GOLD = 'gold', 'Gold Partner'
    SILVER = 'silver', 'Silver Partner'
    CUSTOM = 'custom', 'Custom Sponsorship'


class SponsorInquiryStatus(models.TextChoices):
    NEW = 'new', 'New'
    CONTACTED = 'contacted', 'Contacted'
    CLOSED = 'closed', 'Closed'


class SponsorInquiry(BaseModel):
    full_name = models.CharField(max_length=200)
    company_name = models.CharField(max_length=255)
    email = models.EmailField(db_index=True)
    tier_interest = models.CharField(max_length=32, choices=SponsorInterest.choices)
    phone = models.CharField(max_length=30, blank=True)
    requirements = models.TextField(blank=True)
    status = models.CharField(
        max_length=32,
        choices=SponsorInquiryStatus.choices,
        default=SponsorInquiryStatus.NEW,
        db_index=True,
    )

    class Meta:
        db_table = 'sponsor_inquiries'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.company_name} ({self.email})'


class SpeakerTrack(models.TextChoices):
    ETHICAL_AI = 'ethical_ai', 'Ethical AI'
    UMMAH_FINTECH = 'ummah_fintech', 'Ummah Fintech'
    WEB3_TRUST = 'web3_trust', 'Web3 & Trust'
    SOCIAL_GOOD = 'social_good', 'Tech for Social Good'
    GLOBAL_CONNECTIVITY = 'global_connectivity', 'Global Connectivity'


class SpeakerSessionFormat(models.TextChoices):
    KEYNOTE = 'keynote', 'Keynote'
    WORKSHOP = 'workshop', 'Workshop'
    PANEL = 'panel', 'Panel'


class SpeakerApplicationStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    SUBMITTED = 'submitted', 'Submitted'
    UNDER_REVIEW = 'under_review', 'Under Review'
    ACCEPTED = 'accepted', 'Accepted'
    REJECTED = 'rejected', 'Rejected'


class SpeakerApplicationSource(models.TextChoices):
    PUBLIC = 'public', 'Public application'
    INVITED = 'invited', 'Admin invite'


class SpeakerApplication(BaseModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='speaker_applications',
        db_column='user_id',
    )
    source = models.CharField(
        max_length=16,
        choices=SpeakerApplicationSource.choices,
        default=SpeakerApplicationSource.PUBLIC,
        db_index=True,
    )
    full_name = models.CharField(max_length=200)
    email = models.EmailField(db_index=True)
    professional_title = models.CharField(max_length=200)
    organization = models.CharField(max_length=255)
    occupation = models.CharField(max_length=200, blank=True)
    role = models.CharField(max_length=200, blank=True)
    bio = models.TextField()
    cv_asset = models.ForeignKey(
        'cms.MediaAsset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='speaker_cvs',
    )
    profile_image_asset = models.ForeignKey(
        'cms.MediaAsset',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='speaker_applications',
    )
    linkedin_url = models.URLField(blank=True)
    twitter_handle = models.CharField(max_length=120, blank=True)
    instagram_handle = models.CharField(max_length=120, blank=True)
    session_title = models.CharField(max_length=300)
    track = models.CharField(max_length=32, choices=SpeakerTrack.choices)
    session_format = models.CharField(max_length=32, choices=SpeakerSessionFormat.choices)
    target_audience = models.CharField(max_length=255, blank=True)
    abstract = models.TextField()
    key_takeaways = models.TextField()
    tech_requirements = models.TextField(blank=True)
    co_speakers = models.TextField(blank=True)
    status = models.CharField(
        max_length=32,
        choices=SpeakerApplicationStatus.choices,
        default=SpeakerApplicationStatus.SUBMITTED,
        db_index=True,
    )

    class Meta:
        db_table = 'speaker_applications'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['email'],
                condition=models.Q(deleted_at__isnull=True, user__isnull=True),
                name='unique_speaker_application_email_anon',
            ),
            models.UniqueConstraint(
                fields=['user'],
                condition=models.Q(deleted_at__isnull=True, user__isnull=False),
                name='unique_speaker_application_per_user',
            ),
        ]

    def __str__(self):
        return f'{self.full_name} — {self.session_title}'


class TicketWaitlistTier(models.TextChoices):
    GENERAL = 'general', 'General interest'
    EARLY_BIRD = 'early_bird', 'Early Bird'
    STANDARD = 'standard', 'Standard'
    VIP = 'vip', 'VIP'


class TicketAttendeeType(models.TextChoices):
    STUDENT = 'student', 'Student'
    PROFESSIONAL = 'professional', 'Young professional'
    FOUNDER = 'founder', 'Founder'
    COMMUNITY_LEADER = 'community_leader', 'Community leader'
    OTHER = 'other', 'Other'


class TicketAttendanceMode(models.TextChoices):
    IN_PERSON = 'in_person', 'In person'
    ONLINE = 'online', 'Online'


class TicketWaitlistStatus(models.TextChoices):
    NEW = 'new', 'New'
    CONTACTED = 'contacted', 'Contacted'
    CONVERTED = 'converted', 'Converted'
    CONFIRMED = 'confirmed', 'Confirmed'
    DECLINED = 'declined', 'Declined'
    CLOSED = 'closed', 'Closed'


class WaitlistReply(models.TextChoices):
    YES = 'yes', 'Yes'
    NO = 'no', 'No'


class TicketWaitlistSource(models.TextChoices):
    WEBSITE = '', 'Website'
    IMPORT = 'import', 'Imported list'


class TicketWaitlist(BaseModel):
    event = models.ForeignKey(
        'events.Event',
        on_delete=models.PROTECT,
        related_name='waitlist_entries',
        db_column='event_id',
    )
    full_name = models.CharField(max_length=200)
    email = models.EmailField(db_index=True)
    tier_interest = models.CharField(
        max_length=32,
        choices=TicketWaitlistTier.choices,
        default=TicketWaitlistTier.GENERAL,
    )
    phone = models.CharField(max_length=30, blank=True)
    attendee_type = models.CharField(max_length=32, choices=TicketAttendeeType.choices, blank=True)
    attendance_mode = models.CharField(
        max_length=16,
        choices=TicketAttendanceMode.choices,
        default=TicketAttendanceMode.IN_PERSON,
    )
    organisation = models.CharField(max_length=200, blank=True)
    status = models.CharField(
        max_length=32,
        choices=TicketWaitlistStatus.choices,
        default=TicketWaitlistStatus.NEW,
        db_index=True,
    )
    # Set when staff move the entry to Confirmed; cleared if they move it back.
    confirmed_at = models.DateTimeField(null=True, blank=True)
    confirmed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
        db_column='confirmed_by_id',
    )

    source = models.CharField(max_length=16, choices=TicketWaitlistSource.choices, blank=True)
    external_id = models.CharField(max_length=100, blank=True)  # the person's ID in an imported list
    # "Will you be joining us?" requests. The token is the person's private reply link.
    rsvp_token = models.CharField(max_length=64, null=True, blank=True, unique=True)
    invited_at = models.DateTimeField(null=True, blank=True, db_index=True)
    reminded_at = models.DateTimeField(null=True, blank=True, db_index=True)
    rsvp_response = models.CharField(max_length=3, choices=WaitlistReply.choices, blank=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    confirmation_sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'ticket_waitlist'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['event', 'email'],
                condition=models.Q(deleted_at__isnull=True),
                name='unique_ticket_waitlist_event_email_alive',
            ),
        ]

    def __str__(self):
        return f'{self.full_name} ({self.email})'


class NewsletterSubscriberStatus(models.TextChoices):
    SUBSCRIBED = 'subscribed', 'Subscribed'
    UNSUBSCRIBED = 'unsubscribed', 'Unsubscribed'


class NewsletterSubscriber(BaseModel):
    email = models.EmailField(db_index=True)
    status = models.CharField(
        max_length=32,
        choices=NewsletterSubscriberStatus.choices,
        default=NewsletterSubscriberStatus.SUBSCRIBED,
        db_index=True,
    )

    class Meta:
        db_table = 'newsletter_subscribers'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['email'],
                condition=models.Q(deleted_at__isnull=True),
                name='unique_newsletter_email_alive',
            ),
        ]

    def __str__(self):
        return self.email
