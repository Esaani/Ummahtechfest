# Ummah Tech Fest — Project Overview

One-page map of the app. Derived from the code (`backend/common/admin_roles.py`,
the Django models, `frontend/src/App.jsx`, each app's `urls.py`). If you change roles,
models or routes, update this file.

## 1. Vocabulary

| Term | Meaning here |
|---|---|
| **Account / User** | One login (email + password). Everyone who signs in is a `User`. |
| **Journey** | What a participant is *doing*: attending, speaking, volunteering. A journey is a record (a pass registration or an application) attached to a User, not a separate kind of account. |
| **Portal** | A set of screens behind login. There are two: the **Volunteer Portal** and the **Admin Portal**. |
| **Admin role** | A label on a staff User (`admin_role`) that grants a set of **permissions**. |
| **Permission** | A key such as `cms.manage`. Endpoints and admin screens check permissions, never role names. |

So: **Speaker, Volunteer and Attendee are journeys. Content Manager, Finance etc. are admin roles.** A staff member can also be a volunteer; they are different things.

## 2. Who uses the app

```mermaid
flowchart TB
    V[Visitor<br/>no account]
    P[Participant<br/>has an account]
    S[Staff<br/>account + admin_role]
    SA[Superadmin<br/>all permissions]

    V -->|verify email, set password| P
    V -.->|newsletter, waitlist,<br/>sponsor inquiry| PUB[(Public forms)]

    P --> A[Attend: PassRegistration + Payment]
    P --> SP[Speak: SpeakerApplication]
    P --> VO[Volunteer: VolunteerApplication]

    VO -->|accepted| VP[[Volunteer Portal<br/>/volunteer/portal]]
    S --> AP[[Admin Portal<br/>/admin]]
    SA --> AP
```

Staff are created by invitation (`StaffInvite`). Speakers and volunteers can also be
invited directly (`ParticipantInvite`).

## 3. Admin Portal: roles and permissions

Permissions are defined in `backend/common/admin_roles.py` and mirrored in
`frontend/src/config/adminPermissions.js` (keep both in sync).

| Admin role | `cms.manage` | `submissions.manage` | `users.manage` | `finance.manage` |
|---|:-:|:-:|:-:|:-:|
| Content manager | ✅ | | | |
| Submissions reviewer | | ✅ | | |
| User manager | | | ✅ | |
| Operations | ✅ | ✅ | | |
| Finance manager | | | | ✅ |
| Superadmin | ✅ | ✅ | ✅ | ✅ |

What each permission unlocks:

| Permission | Admin screens | Backend |
|---|---|---|
| `cms.manage` | Home content, sections, speakers, sponsors, schedule, media, attendee voices, passes | `apps/cms`, pass types in `apps/registrations` |
| `submissions.manage` | Submissions (speaker applications, sponsor inquiries, waitlist), volunteer applications, volunteer portal (roles, tasks, announcements), donations list | `apps/outreach` admin, `apps/volunteers` admin, `AdminDonationListView` in `apps/payments` |
| `users.manage` | Users, staff invites, participant invites | `apps/accounts` admin |
| `finance.manage` | Finance (overview, wallets, transactions, bills, expenses, goals), withdrawals | `apps/payments` |

## 4. Backend domains

```mermaid
flowchart LR
    subgraph accounts[accounts: who you are]
        User; Invites[StaffInvite / ParticipantInvite]; OTP[EmailVerification / PasswordReset]
    end
    subgraph registrations[registrations: attending]
        PassType; PassRegistration
    end
    subgraph outreach[outreach: inbound interest]
        SpeakerApplication; SponsorInquiry; TicketWaitlist; NewsletterSubscriber
    end
    subgraph volunteers[volunteers: helping run it]
        VolunteerRole; VolunteerApplication; VolunteerTask; VolunteerAnnouncement
    end
    subgraph cms[cms: what the public site shows]
        SiteSection; FeaturedSpeaker; ScheduleSession; FeaturedSponsor; SponsorshipPackage; AttendeeVoice; MediaAsset
    end
    subgraph payments[payments: money]
        Payment; Donation; WithdrawalRequest; Finance[Wallet / Bill / Expense / Goal]
    end

    User --> PassRegistration --> Payment
    User --> SpeakerApplication -->|accepted| FeaturedSpeaker
    User --> VolunteerApplication --> VolunteerTask
    Payment --> Donation
```

Stack: Django + DRF, PostgreSQL (host), Redis, Celery, React + Vite. All models inherit
`BaseModel` (UUID id, `created_at`, `updated_at`, soft delete via `deleted_at`).

## 5. Data model (ER, from the actual models)

Only relations and key fields; see each app's `models.py` for the rest.

```mermaid
erDiagram
    User ||--o{ PassRegistration : registers
    User ||--o{ SpeakerApplication : submits
    User ||--o{ VolunteerApplication : submits
    User ||--o{ StaffInvite : "is invited via"
    User ||--o{ ParticipantInvite : "is invited via"
    User ||--o{ PasswordReset : requests
    User ||--o{ Payment : makes
    User ||--o{ MediaAsset : uploads

    PassType ||--o{ PassRegistration : "type of"
    PassRegistration ||--o{ Payment : "paid by"
    Payment ||--o| Donation : "may be"

    SpeakerApplication |o--o| FeaturedSpeaker : "published as"
    MediaAsset ||--o{ SpeakerApplication : "cv / photo"
    MediaAsset ||--o{ VolunteerApplication : "cv / photo"
    MediaAsset ||--o{ FeaturedSpeaker : image
    MediaAsset ||--o{ FeaturedSponsor : logo
    MediaAsset ||--o{ AttendeeVoice : image

    VolunteerRole ||--o{ VolunteerApplication : "assigned to"
    VolunteerApplication ||--o{ VolunteerApplicationPreferredRole : prefers
    VolunteerRole ||--o{ VolunteerApplicationPreferredRole : "preferred in"
    VolunteerApplication ||--o{ VolunteerApplicationStatusHistory : "status log"
    VolunteerApplication ||--o{ VolunteerTask : "gets"
    VolunteerRole ||--o{ VolunteerTask : "targets (optional)"
    VolunteerRole ||--o{ VolunteerAnnouncement : "targets (optional)"
    User ||--o{ VolunteerAnnouncement : posts

    User ||--o{ WithdrawalRequest : "requests / approves"
    FinanceWallet ||--o{ FinanceExpense : "paid from"

    User {
        uuid id
        string email
        string admin_role
        bool is_superuser
    }
    PassType {
        uuid id
        string name
        string flow
    }
    PassRegistration {
        uuid id
        string status
    }
    SpeakerApplication {
        uuid id
        string status
        string track
    }
    VolunteerApplication {
        uuid id
        string status
    }
    Payment {
        uuid id
        string provider
        string purpose
        string status
    }
```

Standalone tables with no foreign keys: `SiteSection`, `ScheduleSession`,
`SponsorshipPackage`, `SponsorshipBenefitRow`, `SponsorInquiry`, `TicketWaitlist`,
`NewsletterSubscriber`, `EmailVerification`, `FinanceBill`, `FinanceGoal`.

## 6. Frontend map

| Area | Routes (`frontend/src/App.jsx`) |
|---|---|
| Public | `/`, `/schedule`, `/ghana-2026`, `/tickets`, `/sponsor`, `/accommodation`, `/visa-support` |
| Account | `/create-account`, `/login`, `/forgot-password`, `/reset-password`, `/accept-invite`, `/accept-participant-invite` |
| Attend | `/signup`, `/special-access`, `/professional-details`, `/verification`, `/payment`, `/payment/verify`, `/registration/confirmation`, `/registration/status`, `/success` |
| Speak | `/speaker/apply`, `/speaker/onboarding` |
| Volunteer | `/volunteer`, `/volunteer/apply`, `/volunteer/status`, `/volunteer/portal` |
| Staff | `/admin/*` (AdminPortal; screens shown depend on permissions) |

Pages can be switched to "coming soon" with `live: false` in `frontend/src/config/pages.js`.

## 7. Known gaps in this document

- Per-field detail and API request/response shapes live in `/api/v1/docs/` (dev only) and the older `UmmahTechFest_Project_Documentation.md`.
- `system-entities.md` and the `.drawio` files predate the volunteer portal and finance module; this file supersedes them where they disagree.
