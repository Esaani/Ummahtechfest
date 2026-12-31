# Pushing this update to production

What to do, in order, when the `mylar` branch goes live. Read the whole page once before starting.
Companion docs: `docs/PUBLIC_STAFF_SPLIT.md` (why there are two sites), `.env.example` (every variable).

## What is in this update

| Area | Change |
|---|---|
| Public site | Prototype look on every page; scroll animations, wave and slant section edges, hero parallax; free "Claim your free seat" registration; Sponsor page without tiers (interest dropdown + phone); new thank-you page after a donation; speaker groups and social links |
| Accounts | No public sign-up. Only invited staff can sign in; speakers, volunteers and attendees use email forms (no login) |
| Two sites | Public site on `ummahtechfest.com`, staff portal on `staff.ummahtechfest.com`, one shared API |
| Security | Applicant CVs/photos are private; uploads are checked by content; strict text, name, email and phone validation on every public form; payment amount/currency checks; login no longer reveals which emails exist; the server refuses to start with unsafe production settings |
| Removed | `/ghana-2026`, `/accommodation`, `/visa-support`, the paid-pass and account pages, and the API endpoints `registrations/pass-types/`, `registrations/me/`, `registrations/open/`, `registrations/special-access/`, `payments/initialize/` (they now return 404). Old links redirect to `/tickets` or `/`. The database tables are untouched. |

## Before you start

1. **Back up the database** (host Postgres). Take a dump and keep it until the update is verified.
2. **Cloudflare Turnstile**: in the Cloudflare dashboard, add `staff.ummahtechfest.com` to the widget's allowed hostnames. Have the site key and secret key ready.
3. **DNS and TLS** for `staff.ummahtechfest.com` (certificate, then the `staff.ummahtechfest.com` server block from `nginx/host-production.conf`).
4. `NUM_PROXIES`: the domain is behind Cloudflare and nginx appends to `X-Forwarded-For`, so use **2** (Cloudflare + nginx). Use 1 only if Cloudflare proxying is ever switched off.

## 1. Update the server `.env`

The server's `.env` is never committed. Add or change these (full list with comments is at the bottom of `.env.example`):

```
APP_ENV=production
DEBUG=False
ENABLE_API_DOCS=False
DJANGO_SECRET_KEY=<unique, 32+ characters>
TURNSTILE_SITE_KEY=<from Cloudflare>
TURNSTILE_SECRET_KEY=<from Cloudflare>
NUM_PROXIES=2
STAFF_URL=https://staff.ummahtechfest.com
PUBLIC_URL=https://ummahtechfest.com
STAFF_FRONTEND_URL=https://staff.ummahtechfest.com
STAFF_STATIC_PORT=8083
CORS_ALLOWED_ORIGINS=https://ummahtechfest.com,https://staff.ummahtechfest.com
# only once HTTPS works everywhere:
# SECURE_HSTS_SECONDS=31536000
```

The backend **will not start** with `APP_ENV=production` unless `DEBUG=False`, the secret key is unique and 32+ characters,
`ENABLE_API_DOCS=False` and `TURNSTILE_SECRET_KEY` is set. If it exits right after deploy, read `docker compose -f docker-compose.prod.yml logs -f backend celery`: the
message starts with "Unsafe production configuration" and lists what to fix.

## 2. Deploy

```bash
git fetch && git checkout mylar && git pull     # confirm you are on the branch the live server uses
docker compose -f docker-compose.prod.yml up -d --build   # rebuilds backend, celery, public frontend and staff frontend
docker compose -f docker-compose.prod.yml exec backend python manage.py migrate   # applies the migrations below
```

Migrations in this update (all additive, safe to re-run):

- `cms.0011` to `cms.0013` speaker groups (including keynote), social links, private file storage
- `events.0001` to `events.0004` events (0004 adds an event image and "About this event" text, set under Staff → Events → Edit details); creates the first event with **no date, venue or time**
- `outreach.0010` to `outreach.0012` existing free-seat sign-ups are attached to that first event
- `outreach.0013` adds the waitlist "Will you be joining us?" fields (new columns only)
- `outreach.0014` adds where a waitlist entry came from (new columns only)
- `volunteers.0007` records who has been emailed each volunteer announcement (new table only)
- `outreach.0008` free-seat registration details (phone, attendee type, mode, organisation)
- `outreach.0009` sponsor enquiry "interested in" and phone
- `volunteers.0006` guest volunteer applications (email identifies the person; existing applications are backfilled from their account)

`docker compose -f docker-compose.prod.yml exec backend python manage.py seed` is optional (all seeders are idempotent). Run it if the homepage or sponsor content looks empty.

Seeders never overwrite content already in the database, so two one-off commands update the stored homepage copy.
Each prints what it would change; add `--apply` to write it (safe to re-run):

```bash
docker compose -f docker-compose.prod.yml exec backend python manage.py update_event_year             # Ghana 2027 / January dates (if not already run)
docker compose -f docker-compose.prod.yml exec backend python manage.py update_event_figures           # removes the "5,000+" attendee claim from the stored homepage hero text
docker compose -f docker-compose.prod.yml exec backend python manage.py update_event_figures --apply
```

Also delete the "Test" partner in Admin → Sponsors (it appears in the homepage logo strip).

If the nginx config changed, reload it (`sudo nginx -t && sudo systemctl reload nginx`) after adding the staff server block.

### After the containers are up

1. **Event details:** Staff site → Events → **Edit details** on the event. Fill date, venue, time and format.
   The Schedule page hides its facts strip and "Getting there" until these are set.
2. **Move applicant files out of public storage.** The first command only lists them. The second copies each file to the
   server and then **permanently deletes the public copy**, so take the media backup below first and read the list.
   ```bash
   docker compose -f docker-compose.prod.yml exec backend python manage.py secure_applicant_files
   docker compose -f docker-compose.prod.yml exec backend python manage.py secure_applicant_files --apply
   ```
   Then purge the Cloudflare cache for `media.ummahtechfest.com`.
3. **Back up the media volume, now and on a schedule.** Applicant files live only there, not in the database or R2.
   ```bash
   docker volume ls | grep utf_media     # confirm the volume name
   docker run --rm -v ummahtechfest_utf_media:/m:ro -v "$PWD/..":/b alpine tar czf /b/utf-media-$(date +%F).tgz -C /m .
   ```
   Store the archive somewhere private and off this server.

## 3. Verify (do these in order)

1. `https://staff.ummahtechfest.com` shows "Staff sign in". Sign in with your admin account **before anything else**. The public site no longer serves the admin, so if this fails nobody can reach it (see Rollback).
2. `https://ummahtechfest.com/login` (or `/admin`) forwards to the staff site.
3. Public pages: home, schedule, speakers, tickets, sponsor, volunteer. Check scrolling, the wave edges and the footer.
4. Submit each form once with real details and confirm the email arrives: free-seat registration, sponsor enquiry, speaker application, volunteer application, newsletter.
5. Try one bad input (for example `<b>test</b>` as a name): the form must refuse it.
6. Make a small donation. After Paystack returns, the thank-you page must show "JazakAllah khair". If it shows "We could not confirm yet", check `docker compose -f docker-compose.prod.yml logs -f backend celery` and the Paystack webhook (below).
7. In Admin: Dashboard counts, Submissions (free seats show phone, attendee type and organisation), Speakers, Sponsors, Donations.
8. Confirm applicant files are private: open an old applicant CV URL of the form `https://ummahtechfest.com/media/cms/volunteer-applications/...`. It must return 404.

## Things that can bite

- **Payments not recorded**: check the Paystack dashboard webhook URL is `https://<api host>/api/v1/payments/webhook/paystack/`, that `PAYSTACK_SECRET_KEY` matches the dashboard, and that Redis and Celery are running. The webhook and the verify page now also require the amount and currency to match; a mismatch is logged (`paystack_webhook_mismatch`, `payment_verify_mismatch`) and the payment is not marked successful.
- **Everyone blocked by rate limits**: means `NUM_PROXIES` is too high. Lower it by one. Rate limits dodgeable by a fake header means it is too low or still 0.
- **Staff cannot sign in**: only superusers and users with an admin role can. The error is deliberately generic ("Incorrect email or password") for any failure.
- **Old accounts** (attendees, speakers, volunteers created earlier) can no longer sign in. Their data is kept.
- **Invite and reset emails** link to `STAFF_FRONTEND_URL`. Invites sent before this update still work, because the public host forwards them to the staff site.
- **Old applicant files** keep their previous names but are blocked from the public `/media/` route when flagged private. New uploads get random names.
- Turnstile is invisible unless Cloudflare needs a check. If forms fail with "Please complete the verification", the widget hostname list in Cloudflare is missing a host.

## Rollback

- **Staff site unreachable**: in `docker-compose.prod.yml` set `VITE_APP_MODE: all` for the `frontend` service and rebuild it (`docker compose -f docker-compose.prod.yml up -d --build frontend`). The public host then serves the admin again.
- **Backend will not start**: fix the `.env` item named in the log. As a last resort set `APP_ENV=development` temporarily to bypass the startup checks, then fix and restore it. Do not leave it that way.
- **Code**: `git checkout <previous commit>` and `docker compose -f docker-compose.prod.yml up -d --build`. The migrations are additive, so the database does not need to be rolled back. Restore the backup only if data was damaged.

## Not done on purpose (decide later)

- Duplicate-email messages ("already registered") still reveal that an email is in the system.
- The volunteer status link carries its token in the URL.
- The paid-pass database tables and API still exist (the public side and the staff Passes page are gone). Dropping the tables is a separate, destructive change.
- Moving applicant files into a separate private storage prefix, and per-account login lockout.

## Asking the waitlist to confirm

On Submissions > Ticket waitlist, **Ask to confirm** shows how many people would be emailed and sends nothing until
you press **Send emails**. Each person gets one request, and at most one reminder three days later. A "Yes" confirms
them while the event has places; a "No" marks them Declined and they are not emailed again. Replies close after the
event's last date, so fill in the dates first.

- `RSVP_HOURLY_LIMIT` in `.env` (default 100) caps these emails per hour. Set it below your mail host's limit.
- The links in the email use `SITE_URL`, which must be the public site (`https://ummahtechfest.com`).
- The `celery` container must be running: it sends the emails, a few per minute.

## Importing a list gathered elsewhere

Submissions > Ticket waitlist > **Import list** takes a CSV (UTF-8, up to 2,000 people). First name, last name and email are required;
when `first_name`/`last_name` are empty they are read from `name`. `phone_number`, `guest_id`, `created_at` and
`approval_status` are optional.
Phone numbers are tidied to `+233...` form. A number Excel has rounded (`2.33241E+11`) cannot be recovered, so it is
left empty and listed in the preview; format the phone column as Text before saving to avoid that.
It previews first. `approved`, `pending`, `pending_approval`, `waitlist` or blank come in as **New**; other statuses are
left out. People already on that event's list are not changed, and no email is sent.

## Emailing volunteers

Staff site > Announcements. **Email volunteers** shows how many accepted volunteers would get it and sends nothing
until you press **Send emails**. Each person gets an announcement once. These emails share the `RSVP_HOURLY_LIMIT`
cap with the waitlist emails, and need the `celery` container running. Volunteer tasks are hidden (the volunteer
portal has no sign-in); their data is kept.
