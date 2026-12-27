# Public site vs staff site

The public site no longer has accounts. Visitors register for the event by email, apply to speak or volunteer
by email, and use a private emailed link to check a volunteer application. Staff sign in on their own host.

## Two frontends, one API

Two containers, two ports, built from the same code and both calling the same backend API:

| | Public site | Staff site |
|---|---|---|
| Build mode | `VITE_APP_MODE=public` | `VITE_APP_MODE=staff` |
| Dev (`docker compose up -d`) | http://localhost:5173 | http://localhost:5174 (`STAFF_APP_PORT`) |
| Prod container | `frontend` on 127.0.0.1:8081 | `staff-frontend` on 127.0.0.1:8083 (`STAFF_STATIC_PORT`) |
| Prod domain | ummahtechfest.com | staff.ummahtechfest.com |
| Serves | marketing + free registration, speaker and volunteer applications | `/login`, password reset, invite acceptance, `/admin/*` |

The public build forwards old `/login`, `/admin`, `/accept-invite`, `/reset-password` links to the staff site
(`STAFF_URL`). The staff build sends `/` to `/admin`. A third mode, `all`, (everything in one app) is only the
default when running `npm run dev` without a mode; the compose files never use it. See `frontend/src/config/appMode.js`.

## What identifies people now

- Ticket (free General Attendee Pass): `POST /outreach/ticket-waitlist/`, one registration per email.
- Speaker application: `POST /outreach/speaker-applications/` (guest, one per email).
- Volunteer application: `POST /volunteers/applications/` (guest, one per email). The response never contains the
  status token; it is emailed to the applicant and opens `/volunteer/status?token=…` (view or withdraw).
  Removed: `GET/PATCH /volunteers/applications/me/` and `/eligibility/`.
- Staff (admin RBAC) still use accounts, invites and password reset.

## Cutover checklist (production)

1. DNS for `staff.ummahtechfest.com`; TLS certificate (`sudo certbot certonly --nginx -d staff.ummahtechfest.com`); the staff server
   blocks are already in `nginx/host-production.live.conf` (and `host-production.conf` for default ports). Copy the file to
   `/etc/nginx/sites-available/ummah-tech-fest`, then `sudo nginx -t && sudo systemctl reload nginx`.
2. `.env`: `STAFF_FRONTEND_URL=https://staff.ummahtechfest.com`, add it to `CORS_ALLOWED_ORIGINS`, allow the hostname
   in the Cloudflare Turnstile widget.
3. `docker compose -f docker-compose.prod.yml exec backend python manage.py migrate` (volunteers.0006, outreach.0008, cms.0011).
4. Set `STAFF_URL=https://staff.ummahtechfest.com` and `PUBLIC_URL=https://ummahtechfest.com` in `.env`, then
   `docker compose -f docker-compose.prod.yml up -d --build frontend staff-frontend` (both start together).
   Verify staff login on the staff host first: until it works, nobody can reach the admin, because the public
   build no longer serves it.
6. Verify: public `/login` forwards to the staff host with its query string; an old invite link still works;
   a free registration, a speaker application and a volunteer application each send their email.

Rollback: set `VITE_APP_MODE: all` for `frontend` in `docker-compose.prod.yml` and rebuild it (the public host serves everything again).
Staff sessions are per host (localStorage), so staff sign in again on the staff host.

## Accounts are invite-only

There is no public sign-up. `POST /auth/register/` and `/auth/signup/verify-email/*` were removed (they return 404).
Accounts are created only when a staff member is invited from the admin portal (`/auth/admin/users/invite/`) and the
invitee sets a password at `/accept-invite` on the staff site (`/auth/staff-invite/accept/`).

## The staff portal is staff-only

- `POST /auth/login/` only succeeds for superusers and users with an admin role. Any other account (an old attendee,
  speaker or volunteer account) is refused with the generic "Incorrect email or password" and gets no tokens.
- Speaker/volunteer invites were removed (`/auth/admin/participants/invite/`, `/auth/participant-invite/accept/`,
  the admin "Invite speaker or volunteer" form and the accept page). Old invite links redirect to the home page.
- The staff site no longer routes `/volunteer/portal`. The page (`VolunteerPortal.jsx`) and its API
  (`/volunteers/portal/*`) are kept, unrouted, as the starting point for a future speaker/volunteer portal, which should
  have its own sign-in and host rather than reuse the staff one.

## Not done yet

- `STAFF_FRONTEND_URL` is used for invite and password-reset emails. Pass-payment links still use `FRONTEND_URL`.
- Access tokens already issued to non-staff accounts keep working until they expire; admin APIs still reject them
  because they check the admin role.

