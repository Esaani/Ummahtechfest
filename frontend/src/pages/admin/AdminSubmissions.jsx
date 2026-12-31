import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, downloadCsv, eventApi, outreachApi, volunteerApi } from '../../api/client'
import {
  SUBMISSION_PARTNER_STATUS,
  SUBMISSION_SPEAKER_STATUS,
  SUBMISSION_WAITLIST_STATUS,
  VOLUNTEER_APPLICATION_STATUS,
} from '../../config/adminOptions'

const TABS = [
  { id: 'partners', label: 'Sponsor inquiries', icon: 'handshake' },
  { id: 'speakers', label: 'Speaker applications', icon: 'mic' },
  { id: 'waitlist', label: 'Ticket waitlist', icon: 'confirmation_number' },
  { id: 'confirmed', label: 'Confirmed attendees', icon: 'how_to_reg' },
  { id: 'volunteers', label: 'Volunteer applications', icon: 'volunteer_activism' },
]

// The download beside the table follows the screen: same tab, status, search and event.
function exportPath(tab, { status, q, event, withEmail }) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  const build = (path) => `${path}?${params}`
  if (tab === 'confirmed') {
    params.set('event', event)
    if (withEmail) params.set('include_email', '1')
    return build('/registrations/admin/attendees/export/')
  }
  if (tab === 'waitlist') {
    params.set('event', event)
    if (status) params.set('status', status)
    params.set('exclude_status', 'confirmed')
    return build('/outreach/admin/ticket-waitlist/export/')
  }
  params.set('status', status || 'all')
  return build({
    partners: '/outreach/admin/sponsor-inquiries/export/',
    speakers: '/outreach/admin/speaker-applications/export/',
    volunteers: '/volunteers/admin/applications/export/',
  }[tab])
}

const STATUS_BY_TAB = {
  partners: SUBMISSION_PARTNER_STATUS,
  speakers: SUBMISSION_SPEAKER_STATUS,
  // Confirmed people have their own tab, so the waitlist filter does not offer "Confirmed".
  waitlist: SUBMISSION_WAITLIST_STATUS.filter((o) => o.value !== 'confirmed'),
  confirmed: [],
  volunteers: VOLUNTEER_APPLICATION_STATUS,
}
const EVENT_TABS = ['waitlist', 'confirmed']
const PAGE_SIZE = 25

const PARTNER_STATUS = SUBMISSION_PARTNER_STATUS
const SPEAKER_STATUS = SUBMISSION_SPEAKER_STATUS
const WAITLIST_STATUS = SUBMISSION_WAITLIST_STATUS
const VOLUNTEER_STATUS = VOLUNTEER_APPLICATION_STATUS

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function StatusSelect({ value, options, onChange, disabled, isStaged }) {
  return (
    <select
      className={`bg-surface-container border rounded-lg px-2 py-1 text-xs label-md transition-all ${
        isStaged ? 'border-primary shadow-[0_0_0_1px_rgba(var(--primary-rgb),0.2)]' : 'border-outline-variant/40'
      }`}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label} {isStaged && o.value === value ? '(Staged)' : ''}
        </option>
      ))}
    </select>
  )
}

export default function AdminSubmissions() {
  const [tab, setTab] = useState('partners')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [volunteerRoles, setVolunteerRoles] = useState([])
  const [stagedStatus, setStagedStatus] = useState({})
  const [stagedNotes, setStagedNotes] = useState({})
  const [exporting, setExporting] = useState(false)
  const [withEmail, setWithEmail] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState(null)
  const latestRequest = useRef(0)
  const [events, setEvents] = useState([])
  const [eventSlug, setEventSlug] = useState('')
  const [notice, setNotice] = useState('')
  const [ask, setAsk] = useState(null) // a previewed send, waiting for staff to approve it
  const [asking, setAsking] = useState(false)
  const [upload, setUpload] = useState(null) // a chosen CSV and its preview
  const [importing, setImporting] = useState(false)
  const [newEvent, setNewEvent] = useState(null)
  const [editEvent, setEditEvent] = useState(null)
  const [savingEvent, setSavingEvent] = useState(false)

  useEffect(() => {
    if (tab === 'volunteers') {
      volunteerApi.adminRoles().then((res) => setVolunteerRoles(res.data || [])).catch(() => {})
    }
  }, [tab])

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    const params = { status: statusFilter, q: query, page, pageSize: PAGE_SIZE }
    const forEvent = { ...params, event: eventSlug }
    const req =
      tab === 'partners'
        ? outreachApi.adminSponsorInquiries(params)
        : tab === 'speakers'
          ? outreachApi.adminSpeakerApplications(params)
          : tab === 'volunteers'
            ? volunteerApi.adminApplications(params)
            : tab === 'confirmed'
              ? outreachApi.adminTicketWaitlist({ ...forEvent, status: 'confirmed' })
              : outreachApi.adminTicketWaitlist({ ...forEvent, excludeStatus: 'confirmed' })
    const mine = ++latestRequest.current
    req
      .then((res) => {
        if (mine !== latestRequest.current) return // a newer search or page has been asked for
        setItems(res.data || [])
        setMeta(res.meta || null)
        if (res.meta && res.meta.page !== page) setPage(res.meta.page)
      })
      .catch((err) => {
        if (mine === latestRequest.current) {
          setError(err instanceof ApiError ? err.message : 'Failed to load submissions')
        }
      })
      .finally(() => {
        if (mine === latestRequest.current) setLoading(false)
      })
  }, [tab, statusFilter, query, page, eventSlug])

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventApi.adminList()
      setEvents(res.data || [])
      setEventSlug((current) => current || res.data?.[0]?.slug || '')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load events')
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  // Search waits for a pause in typing, and starts again from the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const selectTab = (id) => {
    setTab(id)
    setStatusFilter('')
    setSearch('')
    setQuery('')
    setPage(1)
    setMeta(null)
    setNotice('')
    setAsk(null)
    setUpload(null)
  }

  const filtersActive = Boolean(statusFilter || query)
  const isWaitlist = tab === 'waitlist' || tab === 'confirmed'
  const currentEvent = events.find((e) => e.slug === eventSlug) || null

  useEffect(() => {
    load()
    setExpandedId(null)
    setDetail(null)
  }, [load])

  const updateStatus = async (id, status, updater) => {
    setUpdatingId(id)
    try {
      const res = await updater(id, { status, status_note: stagedNotes[id] || '' })
      const movedTab =
        (tab === 'waitlist' && res.data.status === 'confirmed') ||
        (tab === 'confirmed' && res.data.status !== 'confirmed')
      if (movedTab) {
        // The person now belongs on the other tab, so they leave this one.
        setItems((prev) => prev.filter((row) => row.id !== id))
        setMeta((prev) => (prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev))
        setExpandedId(null)
        setDetail(null)
        const name = res.data.full_name
        setNotice(
          res.data.status === 'confirmed'
            ? `${name} is confirmed and moved to Confirmed attendees. They were sent an email.`
            : `${name} moved back to the waitlist.`,
        )
        if (res.meta?.over_capacity) {
          setNotice(
            `${name} is confirmed, but this event now has ${res.meta.confirmed} confirmed for ${res.meta.capacity} places.`,
          )
        }
        loadEvents()
      } else {
        setItems((prev) => prev.map((row) => (row.id === id ? res.data : row)))
        if (detail?.id === id) setDetail(res.data)
      }
      setStagedStatus((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
      setStagedNotes((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed')
    } finally {
      setUpdatingId(null)
    }
  }

  const toggleExpand = async (id) => {
    if (expandedId === id) {
      setExpandedId(null)
      setDetail(null)
      return
    }
    setExpandedId(id)
    if (tab === 'speakers' || tab === 'volunteers') {
      try {
        const res =
          tab === 'speakers'
            ? await outreachApi.getSpeakerApplication(id)
            : await volunteerApi.getAdminApplication(id)
        setDetail(res.data)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load application')
      }
    } else {
      setDetail(items.find((r) => r.id === id) || null)
    }
  }

  const patchVolunteer = async (id, payload) => {
    setUpdatingId(id)
    try {
      const res = await volunteerApi.updateAdminApplication(id, payload)
      setItems((prev) => prev.map((row) => (row.id === id ? res.data : row)))
      if (detail?.id === id) setDetail(res.data)
      if (payload.status) {
        setStagedStatus((prev) => {
          const next = { ...prev }
          delete next[id]
          return next
        })
        setStagedNotes((prev) => {
          const next = { ...prev }
          delete next[id]
          return next
        })
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed')
    } finally {
      setUpdatingId(null)
    }
  }

  // First call previews and sends nothing; the second, after approval, sends.
  const askToConfirm = async (kind, dryRun) => {
    setAsking(true)
    setError('')
    setNotice('')
    try {
      const res = await outreachApi.inviteTicketWaitlist({ event: eventSlug, kind, dry_run: dryRun })
      if (dryRun) {
        setAsk({ kind, ...res.data })
      } else {
        setAsk(null)
        setNotice(`${res.data.sent} email${res.data.sent === 1 ? ' is' : 's are'} on the way, sent a few per minute.`)
        load()
      }
    } catch (err) {
      const detail = err instanceof ApiError ? Object.values(err.details || {}).flat()[0] : null
      setError(detail || (err instanceof ApiError ? err.message : 'Nothing was sent. Please try again.'))
    } finally {
      setAsking(false)
    }
  }

  // The first call previews the file and saves nothing; the second, after approval, imports it.
  const sendList = async (file, dryRun) => {
    setImporting(true)
    setError('')
    setNotice('')
    try {
      const body = new FormData()
      body.append('event', eventSlug)
      body.append('file', file)
      body.append('dry_run', String(dryRun))
      const res = await outreachApi.importTicketWaitlist(body)
      if (dryRun) {
        setUpload({ file, ...res.data })
      } else {
        setUpload(null)
        setNotice(`${res.data.imported} ${res.data.imported === 1 ? 'person was' : 'people were'} added. Nobody has been emailed.`)
        load()
        loadEvents()
      }
    } catch (err) {
      setUpload(null)
      const detail = err instanceof ApiError ? Object.values(err.details || {}).flat()[0] : null
      setError(detail || (err instanceof ApiError ? err.message : 'The list was not imported. Please try again.'))
    } finally {
      setImporting(false)
    }
  }

  const runExport = async () => {
    setExporting(true)
    setError('')
    try {
      await downloadCsv(exportPath(tab, { status: statusFilter, q: query, event: eventSlug, withEmail }))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The export did not download. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <h1 className="headline-lg text-primary mb-2">Submissions</h1>
      <p className="body-md text-on-surface-variant mb-8 max-w-2xl">
        Sponsor inquiries, speaker applications, the ticket waitlist and confirmed attendees for each event, and volunteer applications.
      </p>

      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg label-md transition-colors ${
              tab === t.id
                ? 'bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold'
                : 'text-on-surface-variant border border-outline-variant/30 hover:bg-surface-bright/20'
            }`}
          >
            <span className="material-symbols-outlined text-lg">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {EVENT_TABS.includes(tab) && (
        <div className="mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
              Event
              <select
                value={eventSlug}
                onChange={(e) => {
                  setEventSlug(e.target.value)
                  setAsk(null)
                  setUpload(null)
                  setPage(1)
                  setNotice('')
                }}
                className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.slug}>{ev.name}</option>
                ))}
              </select>
            </label>
            {currentEvent && (
              <p className="body-md text-on-surface-variant text-sm pb-2">
                {currentEvent.confirmed_count} confirmed
                {currentEvent.capacity ? ` of ${currentEvent.capacity} places` : ''} · {currentEvent.waitlist_count} on the waitlist
                {!currentEvent.is_open_for_signup && ' · sign-ups closed'}
              </p>
            )}
            <button
              type="button"
              onClick={() => setNewEvent(newEvent ? null : { name: '', capacity: '' })}
              className="px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20"
            >
              {newEvent ? 'Cancel' : 'Add event'}
            </button>
            {currentEvent && (
              <button
                type="button"
                onClick={() =>
                  setEditEvent(
                    editEvent
                      ? null
                      : {
                          venue: currentEvent.venue || '',
                          starts_on: currentEvent.starts_on || '',
                          ends_on: currentEvent.ends_on || '',
                          time_label: currentEvent.time_label || '',
                          format_label: currentEvent.format_label || '',
                          capacity: currentEvent.capacity ?? '',
                          is_open_for_signup: currentEvent.is_open_for_signup,
                        },
                  )
                }
                className="px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20"
              >
                {editEvent ? 'Cancel edit' : 'Edit details'}
              </button>
            )}
          </div>
          {tab === 'waitlist' && currentEvent && (
            <div className="flex flex-wrap gap-3 mt-4">
              {[['invite', 'Ask to confirm', 'mail'], ['reminder', 'Send reminder', 'notifications']].map(([kind, label, icon]) => (
                <button
                  key={kind}
                  type="button"
                  disabled={asking}
                  onClick={() => askToConfirm(kind, true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">{icon}</span>
                  {label}
                </button>
              ))}
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20 cursor-pointer focus-within:ring-2">
                <span className="material-symbols-outlined text-lg" aria-hidden="true">upload</span>
                Import list
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  disabled={importing}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = '' // so the same file can be chosen again
                    if (file) sendList(file, true)
                  }}
                />
              </label>
            </div>
          )}
          {tab === 'waitlist' && upload && (
            <div className="mt-3 p-4 border border-outline-variant/30 rounded-xl" role="region" aria-label="Import preview">
              <p className="body-md">
                <strong>{upload.file.name}</strong> into {currentEvent?.name}: {upload.new} new, {upload.already_on_list} already on the list,{' '}
                {upload.repeated_in_file} repeated in the file, {upload.left_out_by_status} left out by status, {upload.invalid} with problems.
              </p>
              {upload.problems.length > 0 && (
                <ul className="mt-2 text-sm text-on-surface-variant list-disc list-inside">
                  {upload.problems.map((problem) => <li key={problem}>{problem}</li>)}
                  {upload.more_problems > 0 && <li>and {upload.more_problems} more</li>}
                </ul>
              )}
              <p className="mt-2 text-sm text-on-surface-variant">
                Import only people who asked to attend. Nobody is emailed until you press Ask to confirm.
              </p>
              <div className="flex gap-3 mt-3">
                {upload.new > 0 && (
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => sendList(upload.file, false)}
                    className="px-4 py-2 rounded-lg label-md bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold disabled:opacity-50"
                  >
                    {importing ? 'Importing…' : `Import ${upload.new}`}
                  </button>
                )}
                <button type="button" onClick={() => setUpload(null)} className="px-4 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant">
                  {upload.new > 0 ? 'Cancel' : 'Close'}
                </button>
              </div>
            </div>
          )}
          {tab === 'waitlist' && ask && (
            <div className="mt-3 p-4 border border-outline-variant/30 rounded-xl" role="region" aria-label="Confirm sending">
              <p className="body-md">
                {ask.will_send > 0
                  ? `Email ${ask.will_send} ${ask.will_send === 1 ? 'person' : 'people'} ${ask.kind === 'reminder' ? 'a reminder' : 'to ask if they are coming'}?`
                  : ask.eligible > 0
                    ? `The hourly limit of ${ask.hourly_limit} emails is used up. Try again later.`
                    : ask.kind === 'reminder'
                      ? 'Nobody is due a reminder. It goes once, three days after the first email, to people who have not answered.'
                      : 'Everyone waiting has already been asked.'}
                {ask.will_send > 0 && ask.eligible > ask.will_send && ` ${ask.eligible - ask.will_send} more will be left for later (limit ${ask.hourly_limit} an hour).`}
              </p>
              <div className="flex gap-3 mt-3">
                {ask.will_send > 0 && (
                  <button
                    type="button"
                    disabled={asking}
                    onClick={() => askToConfirm(ask.kind, false)}
                    className="px-4 py-2 rounded-lg label-md bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold disabled:opacity-50"
                  >
                    {asking ? 'Sending…' : 'Send emails'}
                  </button>
                )}
                <button type="button" onClick={() => setAsk(null)} className="px-4 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant">
                  {ask.will_send > 0 ? 'Cancel' : 'Close'}
                </button>
              </div>
            </div>
          )}
          {currentEvent && (
            <p className="body-md text-on-surface-variant text-xs mt-2">
              Sign-up page for this event: <code>/tickets/{currentEvent.slug}</code>
            </p>
          )}
          {editEvent && currentEvent && (
            <form
              aria-label="Edit event details"
              className="grid sm:grid-cols-2 gap-4 mt-4 p-4 border border-outline-variant/30 rounded-xl"
              onSubmit={async (e) => {
                e.preventDefault()
                setSavingEvent(true)
                setError('')
                try {
                  await eventApi.adminUpdate(currentEvent.id, {
                    venue: editEvent.venue,
                    starts_on: editEvent.starts_on || null,
                    ends_on: editEvent.ends_on || null,
                    time_label: editEvent.time_label,
                    format_label: editEvent.format_label,
                    capacity: editEvent.capacity === '' ? null : Number(editEvent.capacity),
                    is_open_for_signup: editEvent.is_open_for_signup,
                  })
                  await loadEvents()
                  setEditEvent(null)
                  setNotice(`${currentEvent.name} was updated. The public pages now show these details.`)
                } catch (err) {
                  const detail = err instanceof ApiError ? Object.values(err.details || {}).flat()[0] : null
                  setError(detail || (err instanceof ApiError ? err.message : 'The event was not updated.'))
                } finally {
                  setSavingEvent(false)
                }
              }}
            >
              {[
                ['Venue', 'venue', 'text', 255, 'Shown on the Schedule page and the sign-up page'],
                ['Start date', 'starts_on', 'date'],
                ['End date (leave empty for one day)', 'ends_on', 'date'],
                ['Time, as the public should read it', 'time_label', 'text', 80, 'e.g. 1:30 - 4:00 PM GMT'],
                ['Format', 'format_label', 'text', 80, 'e.g. In person + online'],
                ['Places (empty for no limit)', 'capacity', 'number'],
              ].map(([label, key, type, max, hint]) => (
                <label key={key} className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
                  {label}
                  <input
                    type={type}
                    min={type === 'number' ? 1 : undefined}
                    maxLength={max}
                    placeholder={hint}
                    value={editEvent[key]}
                    onChange={(e) => setEditEvent({ ...editEvent, [key]: e.target.value })}
                    className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md"
                  />
                </label>
              ))}
              <label className="flex items-center gap-2 label-md text-on-surface-variant text-xs sm:col-span-2">
                <input
                  type="checkbox"
                  checked={editEvent.is_open_for_signup}
                  onChange={(e) => setEditEvent({ ...editEvent, is_open_for_signup: e.target.checked })}
                />
                Open for sign-up
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="px-4 py-2 rounded-lg label-md bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold disabled:opacity-50"
                >
                  {savingEvent ? 'Saving…' : 'Save details'}
                </button>
              </div>
            </form>
          )}
          {newEvent && (
            <form
              className="flex flex-wrap items-end gap-4 mt-4 p-4 border border-outline-variant/30 rounded-xl"
              onSubmit={async (e) => {
                e.preventDefault()
                setSavingEvent(true)
                setError('')
                try {
                  const res = await eventApi.adminCreate({
                    name: newEvent.name,
                    ...(newEvent.capacity ? { capacity: Number(newEvent.capacity) } : {}),
                  })
                  await loadEvents()
                  setEventSlug(res.data.slug)
                  setPage(1)
                  setNewEvent(null)
                  setNotice(`${res.data.name} was added. Its sign-up page is /tickets/${res.data.slug}.`)
                } catch (err) {
                  const detail = err instanceof ApiError ? Object.values(err.details || {}).flat()[0] : null
                  setError(detail || (err instanceof ApiError ? err.message : 'The event was not added.'))
                } finally {
                  setSavingEvent(false)
                }
              }}
            >
              <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
                Event name
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  value={newEvent.name}
                  onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                  className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md w-72 max-w-full"
                />
              </label>
              <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
                Places (optional)
                <input
                  type="number"
                  min={1}
                  value={newEvent.capacity}
                  onChange={(e) => setNewEvent({ ...newEvent, capacity: e.target.value })}
                  className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md w-32"
                />
              </label>
              <button
                type="submit"
                disabled={savingEvent}
                className="px-4 py-2 rounded-lg label-md bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold disabled:opacity-60"
              >
                {savingEvent ? 'Adding…' : 'Add event'}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-4 mb-6">
        <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
          Search
          <input
            type="search"
            value={search}
            maxLength={100}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, organisation"
            className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md w-64 max-w-full"
          />
        </label>
        {tab !== 'confirmed' && (
        <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
          Status
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className="bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md"
          >
            <option value="">All statuses</option>
            {STATUS_BY_TAB[tab].map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        )}
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('')
              setSearch('')
              setQuery('')
              setPage(1)
            }}
            className="px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20"
          >
            Clear filters
          </button>
        )}
        {meta && meta.total > 0 && (
          <p className="body-md text-on-surface-variant text-sm ml-auto" aria-live="polite">
            Showing {(meta.page - 1) * meta.page_size + 1}–{Math.min(meta.page * meta.page_size, meta.total)} of {meta.total}
          </p>
        )}
        <div className={`flex items-center gap-3 ${meta && meta.total > 0 ? '' : 'ml-auto'}`}>
          {tab === 'confirmed' && (
            <label className="flex items-center gap-2 label-md text-on-surface-variant text-xs">
              <input type="checkbox" checked={withEmail} onChange={(e) => setWithEmail(e.target.checked)} />
              Include emails
            </label>
          )}
          <button
            type="button"
            onClick={runExport}
            disabled={exporting || (EVENT_TABS.includes(tab) && !eventSlug)}
            title="Downloads every page of this list, with your status filter and search applied. Contact details only. It holds personal data, so share it with care."
            className="flex items-center gap-2 px-4 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">download</span>
            {exporting ? 'Preparing…' : 'Download CSV'}
          </button>
        </div>
      </div>

      {notice && <p className="mb-4 p-3 rounded-lg bg-primary-fixed/15 body-md" role="status">{notice}</p>}
      {error && <p className="mb-4 p-3 rounded-lg bg-error/10 body-md" role="alert">{error}</p>}

      {loading ? (
        <p className="body-md text-on-surface-variant">Loading…</p>
      ) : items.length === 0 ? (
        <div className="glass-panel p-10 rounded-2xl text-center">
          <p className="body-md text-on-surface-variant">
            {filtersActive ? 'Nothing matches these filters.' : 'No submissions yet.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-outline-variant/30 label-md text-on-surface-variant uppercase text-[10px]">
                {tab === 'partners' && (
                  <>
                    <th className="py-3 pr-4">Company</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Tier</th>
                  </>
                )}
                {tab === 'speakers' && (
                  <>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Session</th>
                    <th className="py-3 pr-4">Track</th>
                  </>
                )}
                {isWaitlist && (
                  <>
                    <th className="py-3 pr-4">Name</th>
                    <th className="py-3 pr-4">Email</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Attendee</th>
                    <th className="py-3 pr-4">Organisation</th>
                  </>
                )}
                {tab === 'volunteers' && (
                  <>
                    <th className="py-3 pr-4">Applicant</th>
                    <th className="py-3 pr-4">Pathways</th>
                    <th className="py-3 pr-4">Experience</th>
                  </>
                )}
                <th className="py-3 pr-4">Submitted</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <Fragment key={row.id}>
                  <tr className="border-b border-outline-variant/20 body-md">
                    {tab === 'partners' && (
                      <>
                        <td className="py-4 pr-4">
                          <button
                            type="button"
                            className="text-left font-medium text-primary hover:underline"
                            onClick={() => toggleExpand(row.id)}
                          >
                            {row.company_name}
                          </button>
                        </td>
                        <td className="py-4 pr-4">
                          <div>{row.full_name}</div>
                          <a href={`mailto:${row.email}`} className="text-sm text-secondary-ink">{row.email}</a>
                        </td>
                        <td className="py-4 pr-4">{row.tier_interest_label || row.tier_interest}</td>
                      </>
                    )}
                    {tab === 'speakers' && (
                      <>
                        <td className="py-4 pr-4">
                          <button
                            type="button"
                            className="text-left font-medium text-primary-ink hover:underline"
                            onClick={() => toggleExpand(row.id)}
                          >
                            {row.full_name}
                          </button>
                          <div className="text-sm text-on-surface-variant">{row.email}</div>
                        </td>
                        <td className="py-4 pr-4 max-w-[200px] truncate">{row.session_title}</td>
                        <td className="py-4 pr-4">{row.track_label || row.track}</td>
                      </>
                    )}
                    {isWaitlist && (
                      <>
                        <td className="py-4 pr-4 font-medium text-primary">
                          {row.full_name}
                          <div className="text-xs font-normal text-on-surface-variant">
                            {row.rsvp_response === 'yes' ? 'Said yes' : row.rsvp_response === 'no' ? 'Said no' : row.invited_at ? 'Awaiting reply' : 'Not asked yet'}
                            {row.source === 'import' && ' · Imported'}
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          <a href={`mailto:${row.email}`} className="text-secondary-ink">{row.email}</a>
                        </td>
                        <td className="py-4 pr-4 whitespace-nowrap">{row.phone || '—'}</td>
                        <td className="py-4 pr-4">
                          <div className="capitalize">{(row.attendee_type || '').replace('_', ' ') || '—'}</div>
                          <div className="text-xs text-on-surface-variant">{row.attendance_mode === 'online' ? 'Online' : 'In person'}</div>
                        </td>
                        <td className="py-4 pr-4">{row.organisation || '—'}</td>
                      </>
                    )}
                    {tab === 'volunteers' && (
                      <>
                        <td className="py-4 pr-4">
                          <button
                            type="button"
                            className="text-left font-medium text-primary hover:underline"
                            onClick={() => toggleExpand(row.id)}
                          >
                            {row.user?.full_name || row.user?.email}
                          </button>
                          <a href={`mailto:${row.user?.email}`} className="text-sm text-secondary-ink block">
                            {row.user?.email}
                          </a>
                        </td>
                        <td className="py-4 pr-4 text-sm">
                          {(row.preferred_roles || []).map((r) => r.name).join(', ') || '—'}
                        </td>
                        <td className="py-4 pr-4">{row.experience_years} yrs</td>
                      </>
                    )}
                    <td className="py-4 pr-4 text-sm text-on-surface-variant whitespace-nowrap">
                      {formatDate(row.created_at)}
                    </td>
                    <td className="py-4">
                      <div className="flex flex-col gap-2 min-w-[140px]">
                        <StatusSelect
                          value={stagedStatus[row.id] || row.status}
                          isStaged={!!stagedStatus[row.id]}
                          disabled={updatingId === row.id}
                          options={
                            tab === 'partners'
                              ? PARTNER_STATUS
                              : tab === 'speakers'
                                ? SPEAKER_STATUS
                                : tab === 'volunteers'
                                  ? VOLUNTEER_STATUS
                                  : WAITLIST_STATUS
                          }
                          onChange={(status) => {
                            if (status === row.status) {
                              setStagedStatus((prev) => {
                                const next = { ...prev }
                                delete next[row.id]
                                return next
                              })
                            } else {
                              setStagedStatus((prev) => ({ ...prev, [row.id]: status }))
                            }
                          }}
                        />
                        {stagedStatus[row.id] && (
                          <div className="flex flex-col gap-2">
                            <textarea
                              placeholder="Add a note to applicant..."
                              className="text-[10px] p-1 bg-surface-container-high border border-primary/20 rounded h-12 w-full focus:outline-none focus:border-primary/50"
                              value={stagedNotes[row.id] || ''}
                              onChange={(e) => setStagedNotes((prev) => ({ ...prev, [row.id]: e.target.value }))}
                            />
                            <div className="flex gap-1 justify-end">
                              <button
                                type="button"
                                className="px-2 py-0.5 rounded text-[10px] border border-outline-variant hover:bg-surface-bright"
                                onClick={() => {
                                  setStagedStatus((prev) => {
                                    const n = { ...prev }; delete n[row.id]; return n
                                  })
                                  setStagedNotes((prev) => {
                                    const n = { ...prev }; delete n[row.id]; return n
                                  })
                                }}
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                className="px-2 py-0.5 rounded text-[10px] bg-primary text-on-primary font-medium hover:bg-primary/90 flex items-center gap-1"
                                onClick={() => {
                                  const status = stagedStatus[row.id]
                                  if (tab === 'volunteers') {
                                    patchVolunteer(row.id, {
                                      status,
                                      status_note: stagedNotes[row.id] || '',
                                    })
                                    return
                                  }
                                  updateStatus(
                                    row.id,
                                    status,
                                    tab === 'partners'
                                      ? outreachApi.updateSponsorInquiry
                                      : tab === 'speakers'
                                        ? outreachApi.updateSpeakerApplication
                                        : outreachApi.updateTicketWaitlist,
                                  )
                                }}
                              >
                                <span className="material-symbols-outlined text-[12px]">check</span>
                                Apply
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedId === row.id && detail && (
                    <tr>
                      <td colSpan={6} className="pb-6">
                        <div className="glass-panel p-8 rounded-2xl shadow-xl border-primary/10 overflow-hidden relative">
                          <div className="absolute top-0 left-0 w-1 h-full bg-primary/20" />
                          <div className="flex justify-between items-center mb-6">
                            <h4 className="text-base font-semibold text-primary flex items-center gap-2">
                              <span className="material-symbols-outlined">description</span>
                              Application Details
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                              <span className="material-symbols-outlined text-sm">schedule</span>
                              Submitted {formatDate(detail.created_at)}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-6">
                              {tab === 'partners' && (
                                <div className="space-y-4">
                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider">Company Bio / Requirements</label>
                                    <p className="text-on-surface leading-relaxed">{detail.requirements || 'N/A'}</p>
                                  </div>
                                </div>
                              )}

                              {tab === 'speakers' && (
                                <div className="space-y-6">
                                  <div className="flex flex-col sm:flex-row gap-4">
                                    {detail.profile_image_url ? (
                                      <img
                                        src={detail.profile_image_url}
                                        alt=""
                                        className="w-24 h-24 rounded-2xl object-cover border-2 border-primary/10"
                                      />
                                    ) : (
                                      <div className="w-24 h-24 rounded-2xl bg-surface-container flex items-center justify-center border border-outline-variant/30 text-on-surface-variant">
                                        <span className="material-symbols-outlined text-3xl">person</span>
                                      </div>
                                    )}
                                    <div className="flex-1 space-y-2">
                                      <div>
                                        <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Title & Organization</label>
                                        <p className="text-on-surface text-sm font-semibold">
                                          {detail.professional_title || '—'} {detail.organization ? `at ${detail.organization}` : ''}
                                        </p>
                                      </div>
                                      {(detail.occupation || detail.role) && (
                                        <div>
                                          <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Occupation / Role</label>
                                          <p className="text-on-surface text-xs">
                                            {detail.occupation || '—'} {detail.role ? `(${detail.role})` : ''}
                                          </p>
                                        </div>
                                      )}
                                      <div>
                                        <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Social Links</label>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-0.5">
                                          {detail.linkedin_url && (
                                            <a href={detail.linkedin_url} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 text-xs">
                                              <span className="material-symbols-outlined text-[14px]">link</span> LinkedIn Profile
                                            </a>
                                          )}
                                          {detail.twitter_handle && (
                                            <div className="text-on-surface flex items-center gap-1 text-xs">
                                              <span className="material-symbols-outlined text-[14px]">alternate_email</span> @{detail.twitter_handle}
                                            </div>
                                          )}
                                          {detail.instagram_handle && (
                                            <div className="text-on-surface flex items-center gap-1 text-xs">
                                              <span className="material-symbols-outlined text-[14px]">group</span> {detail.instagram_handle}
                                            </div>
                                          )}
                                          {!detail.linkedin_url && !detail.twitter_handle && !detail.instagram_handle && (
                                            <span className="text-on-surface-variant italic text-xs">No social links</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant/20">
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Track</label>
                                      <p className="text-on-surface text-xs font-semibold">{detail.track_label || detail.track}</p>
                                    </div>
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Format</label>
                                      <p className="text-on-surface text-xs font-semibold">{detail.session_format_label || detail.session_format}</p>
                                    </div>
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Source</label>
                                      <p className="text-on-surface text-xs font-semibold">
                                        {detail.source === 'invited' ? 'Admin Invite' : 'Public App'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-outline-variant/20">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block mb-1">CV / Resume</label>
                                    {detail.cv_url ? (
                                      <a
                                        href={detail.cv_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary-fixed/10 text-secondary-ink hover:bg-secondary-fixed/20 transition-all text-xs font-semibold"
                                      >
                                        <span className="material-symbols-outlined text-sm">download</span>
                                        Download CV / Resume
                                      </a>
                                    ) : (
                                      <p className="text-xs text-on-surface-variant italic">No CV uploaded</p>
                                    )}
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Speaker Bio</label>
                                    <p className="text-on-surface leading-relaxed bg-surface-container/30 p-3 rounded-lg border border-outline-variant/20 text-sm whitespace-pre-wrap">{detail.bio}</p>
                                  </div>
                                </div>
                              )}

                              {isWaitlist && (
                                <div className="space-y-6">
                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider">Waitlist Interest</label>
                                    <p className="text-on-surface text-lg font-medium">{detail.tier_interest_label || detail.tier_interest}</p>
                                  </div>
                                  <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                                    <p className="text-xs text-primary font-medium mb-1">Waitlist Management</p>
                                    <p className="text-[11px] text-on-surface-variant">Update the status above to move this person through the registration funnel.</p>
                                  </div>
                                </div>
                              )}

                              {tab === 'volunteers' && (
                                <div className="space-y-6">
                                  <div className="flex flex-col sm:flex-row gap-4">
                                    {detail.profile_image_url ? (
                                      <img
                                        src={detail.profile_image_url}
                                        alt=""
                                        className="w-24 h-24 rounded-2xl object-cover border-2 border-primary/10"
                                      />
                                    ) : (
                                      <div className="w-24 h-24 rounded-2xl bg-surface-container flex items-center justify-center border border-outline-variant/30 text-on-surface-variant">
                                        <span className="material-symbols-outlined text-3xl">person</span>
                                      </div>
                                    )}
                                    <div className="flex-1 space-y-2">
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <div>
                                          <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Occupation</label>
                                          <p className="text-on-surface text-sm font-semibold">
                                            {detail.occupation || '—'}
                                          </p>
                                        </div>
                                        <div>
                                          <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Contact Phone</label>
                                          <p className="text-on-surface text-sm">
                                            {detail.phone || '—'}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                        <div>
                                          <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Portfolio</label>
                                          {detail.portfolio_url ? (
                                            <a href={detail.portfolio_url} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 text-xs">
                                              <span className="material-symbols-outlined text-[14px]">work</span> View Portfolio
                                            </a>
                                          ) : (
                                            <span className="text-on-surface-variant italic text-xs">No portfolio</span>
                                          )}
                                        </div>
                                        <div>
                                          <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">LinkedIn</label>
                                          {detail.linkedin_url ? (
                                            <a href={detail.linkedin_url} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 text-xs">
                                              <span className="material-symbols-outlined text-[14px]">link</span> LinkedIn Profile
                                            </a>
                                          ) : (
                                            <span className="text-on-surface-variant italic text-xs">No LinkedIn</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-outline-variant/20">
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Location</label>
                                      <p className="text-on-surface flex items-center gap-1 text-xs font-semibold">
                                        <span className="material-symbols-outlined text-[14px]">location_on</span>
                                        {[detail.city, detail.country].filter(Boolean).join(', ') || 'Remote'}
                                      </p>
                                    </div>
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Experience</label>
                                      <p className="text-on-surface text-xs font-semibold">{detail.experience_years} years</p>
                                    </div>
                                    <div>
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Conduct Accepted</label>
                                      <p className="text-on-surface text-xs font-semibold">
                                        {detail.code_of_conduct_accepted ? 'Yes' : 'No'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-outline-variant/20">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block mb-1">CV / Resume</label>
                                    {detail.cv_url ? (
                                      <a
                                        href={detail.cv_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary-fixed/10 text-secondary-ink hover:bg-secondary-fixed/20 transition-all text-xs font-semibold"
                                      >
                                        <span className="material-symbols-outlined text-sm">download</span>
                                        Download CV / Resume
                                      </a>
                                    ) : (
                                      <p className="text-xs text-on-surface-variant italic">No CV uploaded</p>
                                    )}
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Motivation & Interest</label>
                                    <p className="text-on-surface leading-relaxed bg-surface-container/30 p-3 rounded-lg border border-outline-variant/20 text-sm whitespace-pre-wrap">{detail.motivation}</p>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="space-y-6">
                              {tab === 'speakers' && (
                                <div className="space-y-6">
                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Talk Title & Abstract</label>
                                    <h5 className="text-sm font-bold text-on-surface">{detail.session_title}</h5>
                                    <p className="text-on-surface leading-relaxed text-sm pt-1 whitespace-pre-wrap">{detail.abstract}</p>
                                  </div>
                                  {detail.target_audience && (
                                    <div className="space-y-1">
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Target Audience</label>
                                      <p className="text-on-surface text-sm">{detail.target_audience}</p>
                                    </div>
                                  )}
                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Key Takeaways</label>
                                    <p className="text-on-surface-variant leading-relaxed text-xs italic bg-surface-container/20 p-2.5 rounded border border-outline-variant/10 whitespace-pre-wrap">"{detail.key_takeaways}"</p>
                                  </div>
                                  {detail.tech_requirements && (
                                    <div className="space-y-1">
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Technical Requirements</label>
                                      <p className="text-on-surface text-xs leading-relaxed whitespace-pre-wrap">{detail.tech_requirements}</p>
                                    </div>
                                  )}
                                  {detail.co_speakers && (
                                    <div className="space-y-1">
                                      <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Co-Speakers</label>
                                      <p className="text-on-surface text-xs leading-relaxed whitespace-pre-wrap">{detail.co_speakers}</p>
                                    </div>
                                  )}
                                </div>
                              )}

                              {tab === 'volunteers' && (
                                <div className="space-y-6">
                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Skills Summary</label>
                                    <p className="text-on-surface leading-relaxed text-sm bg-surface-container/20 p-3 rounded-lg border border-outline-variant/10 whitespace-pre-wrap">{detail.skills_summary}</p>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Availability (Days)</label>
                                    <p className="text-on-surface text-sm font-semibold">
                                      {(detail.availability?.days || []).join(', ') || 'None specified'}
                                    </p>
                                  </div>
                                  
                                  <div className="pt-4 border-t border-outline-variant/30 space-y-4">
                                    <div className="flex flex-wrap gap-4">
                                      <label className="flex flex-col gap-1.5 flex-1 max-w-[240px]">
                                        <span className="text-[10px] uppercase font-bold text-primary tracking-wider block">Assignment Decision</span>
                                        <div className="flex items-center gap-2">
                                          <select
                                            className="bg-surface-container border border-outline-variant/40 rounded-xl px-3 py-2 text-sm w-full focus:ring-2 focus:ring-primary/20 transition-all"
                                            value={detail.assigned_role?.id || ''}
                                            disabled={updatingId === detail.id}
                                            onChange={(e) =>
                                              patchVolunteer(detail.id, {
                                                assigned_role_id: e.target.value || null,
                                              })
                                            }
                                          >
                                            <option value="">No Role Assigned</option>
                                            {volunteerRoles.map((r) => (
                                              <option key={r.id} value={r.id}>{r.name}</option>
                                            ))}
                                          </select>
                                          {updatingId === detail.id && (
                                            <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                                          )}
                                        </div>
                                      </label>
                                    </div>

                                    <label className="block">
                                      <span className="text-[10px] uppercase font-bold text-on-surface-variant tracking-wider block">Private Admin Review Notes</span>
                                      <textarea
                                        className="mt-2 w-full bg-surface-container border border-outline-variant/40 rounded-xl px-4 py-3 text-sm min-h-[120px] focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-on-surface-variant/70"
                                        placeholder="Add private notes only visible to staff..."
                                        defaultValue={detail.admin_notes || ''}
                                        disabled={updatingId === detail.id}
                                        onBlur={(e) => {
                                          if (e.target.value !== (detail.admin_notes || '')) {
                                            patchVolunteer(detail.id, { admin_notes: e.target.value })
                                          }
                                        }}
                                      />
                                    </label>
                                  </div>
                                </div>
                              )}

                              {tab === 'partners' && (
                                <div className="space-y-4 pt-4 border-t border-outline-variant/30">
                                   <div className="bg-primary/5 p-4 rounded-xl border border-primary/10">
                                      <p className="text-xs text-primary font-medium mb-1">Status Management</p>
                                      <p className="text-[11px] text-on-surface-variant">Update the partner status above to notify them of their acceptance or review stage.</p>
                                   </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.total_pages > 1 && (
        <nav className="flex items-center justify-between gap-4 mt-6" aria-label="Pages">
          <button
            type="button"
            disabled={loading || meta.page <= 1}
            onClick={() => setPage(meta.page - 1)}
            className="px-4 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="body-md text-on-surface-variant text-sm">
            Page {meta.page} of {meta.total_pages}
          </span>
          <button
            type="button"
            disabled={loading || meta.page >= meta.total_pages}
            onClick={() => setPage(meta.page + 1)}
            className="px-4 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20 disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      )}

    </div>
  )
}
