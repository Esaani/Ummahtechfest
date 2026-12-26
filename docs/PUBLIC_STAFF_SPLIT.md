# Public site vs staff site

The public site no longer has accounts. Visitors register for the event by email, apply to speak or volunteer
by email, and use a private emailed link to check a volunteer application. Staff sign in on their own host.

## Build modes

One codebase, three build modes, chosen with `VITE_APP_MODE` (`frontend/src/config/appMode.js`):

| Mode | Used for | Routes |
|---|---|---|
| `all` (default) | local development; today's single production site | everything, including the legacy account/pass pages |
| `public` | ummahtechfest.com after cutover | marketing + registration pages only. Old `/login`, `/admin`, `/accept-invite`, `/reset-password` links forward to `VITE_STAFF_URL`. Legacy account/pass pages redirect to `/` |
| `staff` | staff.ummahtechfest.com | `/login`, `/forgot-password`, `/reset-password`, `/accept-invite`, `/admin/*`, `/volunteer/portal`; `/` goes to `/admin`; no public header/footer |

## What identifies people now

- Ticket (free General Attendee Pass): `POST /outreach/ticket-waitlist/`, one registration per email.
- Speaker application: `POST /outreach/speaker-applications/` (guest, one per email).
- Volunteer application: `POST /volunteers/applications/` (guest, one per email). The response never contains the
  status token; it is emailed to the applicant and opens `/volunteer/status?token=…` (view or withdraw).
  Removed: `GET/PATCH /volunteers/applications/me/` and `/eligibility/`.
- Staff (admin RBAC) still use accounts, invites and password reset.

## Cutover checklist (production)

1. DNS for `staff.ummahtechfest.com`; TLS certificate; add the server block from `nginx/host-production.conf`.
2. `.env`: `STAFF_FRONTEND_URL=https://staff.ummahtechfest.com`, add it to `CORS_ALLOWED_ORIGINS`, allow the hostname
   in the Cloudflare Turnstile widget.
3. `make prod-migrate` (volunteers.0006, outreach.0008, cms.0011).
4. Start the staff site: `docker compose -f docker-compose.prod.yml --profile staff up -d --build staff-frontend`.
   Verify staff login there before touching the public site.
5. Switch the public site: set `FRONTEND_APP_MODE=public` and `STAFF_URL=https://staff.ummahtechfest.com`, then
   `docker compose -f docker-compose.prod.yml up -d --build frontend`.
6. Verify: public `/login` forwards to the staff host with its query string; an old invite link still works;
   a free registration, a speaker application and a volunteer application each send their email.

Rollback: set `FRONTEND_APP_MODE=all` and rebuild `frontend`; the staff site can stay up.
Staff sessions are per host (localStorage), so staff sign in again on the staff host.

## Accounts are invite-only

There is no public sign-up. `POST /auth/register/` and `/auth/signup/verify-email/*` were removed (they return 404).
Accounts are created only when a staff member is invited from the admin portal (`/auth/admin/users/invite/`) and the
invitee sets a password at `/accept-invite` on the staff site (`/auth/staff-invite/accept/`).

## The staff portal is staff-only

- `POST /auth/login/` only succeeds for superusers and users with an admin role. Any other account (an old attendee,
  speaker or volunteer account) is refused with "Sign-in is for invited staff only" and gets no tokens.
- Speaker/volunteer invites were removed (`/auth/admin/participants/invite/`, `/auth/participant-invite/accept/`,
  the admin "Invite speaker or volunteer" form and the accept page). Old invite links redirect to the home page.
- The staff site no longer routes `/volunteer/portal`. The page (`VolunteerPortal.jsx`) and its API
  (`/volunteers/portal/*`) are kept, unrouted, as the starting point for a future speaker/volunteer portal, which should
  have its own sign-in and host rather than reuse the staff one.

## Not done yet

- `STAFF_FRONTEND_URL` is used for invite and password-reset emails. Pass-payment links still use `FRONTEND_URL`.
- Access tokens already issued to non-staff accounts keep working until they expire; admin APIs still reject them
  because they check the admin role.

