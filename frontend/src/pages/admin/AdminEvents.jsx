import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, eventApi } from '../../api/client'
import { PERM_SUBMISSIONS_MANAGE } from '../../config/adminPermissions'
import { PUBLIC_URL, isStaffMode } from '../../config/appMode'
import { useAuth } from '../../context/AuthContext'
import ImageUploadField from '../../components/admin/ImageUploadField.jsx'
import Pager from '../../components/admin/Pager.jsx'
import { formatEventTime, parseEventTime } from '../../utils/eventTime'
import { usePagination } from '../../hooks/usePagination'

const FIELD_GROUPS = [
  [
    'When and where',
    [
      ['Venue', 'venue', 'text', 255, 'Shown on the Schedule page and the sign-up page'],
      ['Start date', 'starts_on', 'date'],
      ['End date (leave empty for one day)', 'ends_on', 'date'],
      ['Starts at (GMT)', 'time_start', 'time'],
      ['Ends at (GMT)', 'time_end', 'time'],
      ['Format', 'format_label', 'select'],
    ],
  ],
  ['Places and sign-up', [['Places (empty for no limit)', 'capacity', 'number']]],
]

// Kept in step with EVENT_FORMATS on the server.
const FORMATS = ['In person', 'Online', 'In person + online']

const inputClass = 'w-full min-w-0 rounded-lg px-3 py-2 body-md'
const labelClass = 'flex min-w-0 flex-col gap-1 label-md text-on-surface-variant text-xs'
const plainButton = 'admin-btn'
const mainButton = 'admin-btn admin-btn-primary'
const actionClass = 'admin-btn inline-flex items-center justify-center gap-2'

// A calendar date from the API, read as local midnight so it never shifts a day.
function toDate(iso) {
  const [year, month, date] = iso.split('-').map(Number)
  return new Date(year, month - 1, date)
}

const format = (date, options) => date.toLocaleDateString('en-GB', options)
const longDate = (date) => format(date, { day: 'numeric', month: 'long', year: 'numeric' })

function timing(ev) {
  if (!ev.starts_on) return 'No date yet'
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((toDate(ev.starts_on) - today) / 86400000)
  if (days > 1) return `${days} days to go`
  if (days === 1) return '1 day to go'
  if (days === 0) return 'Starts today'
  return toDate(ev.ends_on || ev.starts_on) < today ? 'Ended' : 'Happening now'
}

function Icon({ name, className = 'text-lg' }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {name}
    </span>
  )
}

function DateBlock({ startsOn, endsOn }) {
  const frame = 'flex shrink-0 flex-row flex-wrap items-center gap-x-3 px-4 py-3 sm:w-36 sm:flex-col sm:justify-center sm:text-center'
  if (!startsOn) {
    return (
      <div className={`${frame} bg-surface-container text-on-surface-variant`}>
        <Icon name="event_busy" className="text-3xl" />
        <span className="font-technical text-xs font-bold uppercase tracking-widest">Date not set</span>
      </div>
    )
  }
  const start = toDate(startsOn)
  const end = endsOn && endsOn !== startsOn ? toDate(endsOn) : null
  const sameMonth = end && end.getMonth() === start.getMonth() && end.getFullYear() === start.getFullYear()
  return (
    <div className={`${frame} bg-forest-deep text-white`}>
      <span className="sr-only">
        {longDate(start)}
        {end && ` to ${longDate(end)}`}
      </span>
      <span aria-hidden="true" className="font-technical text-xs font-bold uppercase tracking-[0.18em] text-primary-fixed">
        {format(start, { month: 'short' })}
      </span>
      <span aria-hidden="true" className="font-headline text-4xl font-bold leading-none">
        {sameMonth ? `${start.getDate()}–${end.getDate()}` : start.getDate()}
      </span>
      <span aria-hidden="true" className="font-technical text-sm">
        {start.getFullYear()}
      </span>
      {end && !sameMonth && (
        <span aria-hidden="true" className="font-technical text-xs sm:mt-1">
          to {format(end, { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      )}
    </div>
  )
}

function Places({ ev }) {
  const { name, capacity, confirmed_count: confirmed, waitlist_count: waiting } = ev
  const over = capacity ? confirmed - capacity : 0
  const summary = capacity ? `${confirmed} of ${capacity} places confirmed` : `${confirmed} confirmed`
  let remaining = 'No limit on places'
  if (capacity) {
    if (over > 0) remaining = `Over capacity by ${over}`
    else if (over === 0) remaining = 'All places are taken'
    else remaining = `${-over} ${over === -1 ? 'place' : 'places'} left`
  }
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <strong className="font-headline text-3xl text-primary">{confirmed}</strong>
          <span className="body-md text-sm text-on-surface-variant">
            {capacity ? `of ${capacity} places confirmed` : 'confirmed'}
          </span>
        </p>
        {capacity ? (
          <div
            role="progressbar"
            aria-label={`Places confirmed for ${name}`}
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-valuenow={Math.min(confirmed, capacity)}
            aria-valuetext={summary}
            className="mt-2 h-3 overflow-hidden bg-surface-container-high"
          >
            <div
              className={`h-full ${over > 0 ? 'bg-error' : 'bg-forest'}`}
              style={{ width: `${Math.min(100, (confirmed / capacity) * 100)}%` }}
            />
          </div>
        ) : null}
        <p className={`mt-1 body-md text-sm ${over > 0 ? 'font-bold text-error' : 'text-on-surface-variant'}`}>{remaining}</p>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2 border-t border-outline-variant pt-3 sm:block sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <strong className="font-headline text-3xl text-primary">{waiting}</strong>
        <span className="body-md text-sm text-on-surface-variant sm:block">on the waitlist</span>
      </p>
    </div>
  )
}

// The staff site is a separate build, so it only knows the public address if VITE_PUBLIC_URL is set.
function publicBase() {
  return PUBLIC_URL || (isStaffMode ? '' : window.location.origin)
}

function EventCard({ ev, isEditing, canSeePeople, onToggleEdit, children }) {
  const [copied, setCopied] = useState('')
  const path = `/tickets/${ev.slug}`
  const base = publicBase()
  const link = `${base}${path}`
  const meta = [
    ['location_on', 'Venue', ev.venue],
    ['schedule', 'Time', ev.time_label],
    ['devices', 'Format', ev.format_label],
  ].filter(([, , value]) => value)
  const missing = [
    !ev.starts_on && 'date',
    !ev.venue && 'venue',
    !ev.time_label && 'time',
    !ev.format_label && 'format',
  ].filter(Boolean)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Link copied.')
    } catch {
      setCopied(`Could not copy. The link is ${link}`)
    }
  }

  return (
    <li aria-label={ev.name} className="admin-panel">
      <div className="flex flex-col sm:flex-row">
        <DateBlock startsOn={ev.starts_on} endsOn={ev.ends_on} />
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-6">
          {ev.image_url && <img src={ev.image_url} alt="" className="h-32 w-full object-cover" />}
          <div>
            <h2 className="headline-sm break-words text-primary">{ev.name}</h2>
            <p className="mt-2 flex flex-wrap gap-2">
              <span className={`pill ${ev.is_open_for_signup ? 'pill-live' : 'pill-closed'}`}>
                {ev.is_open_for_signup ? 'Sign-ups open' : 'Sign-ups closed'}
              </span>
              <span className="pill">{timing(ev)}</span>
            </p>
          </div>

          {meta.length > 0 && (
            <dl className="flex flex-wrap gap-x-6 gap-y-2">
              {meta.map(([icon, term, value]) => (
                <div key={term} className="flex min-w-0 items-center gap-2">
                  <dt className="flex text-primary-ink">
                    <Icon name={icon} />
                    <span className="sr-only">{term}</span>
                  </dt>
                  <dd className="body-md min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {missing.length > 0 && (
            <div className="flex gap-3 border-l-4 border-forest bg-secondary-container px-3 py-2 text-forest-deep">
              <Icon name="edit_calendar" />
              <p className="body-md text-sm">
                <strong>Still missing: {missing.join(', ')}.</strong> The public pages hide{' '}
                {missing.length === 1 ? 'it until it is set.' : 'these until they are set.'}
              </p>
            </div>
          )}

          <Places ev={ev} />

          <p className="flex min-w-0 items-start gap-2 body-md text-xs text-on-surface-variant">
            <Icon name="link" />
            <span className="min-w-0 break-all">
              Sign-up page: <code>{path}</code>
            </span>
          </p>
        </div>
      </div>

      <div className="border-t border-outline-variant bg-surface px-4 pb-6 pt-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button type="button" onClick={onToggleEdit} aria-expanded={isEditing} className={actionClass}>
            <Icon name={isEditing ? 'close' : 'edit'} />
            {isEditing ? 'Cancel edit' : 'Edit details'}
          </button>
          {canSeePeople && (
            <Link to={`/admin/submissions?tab=waitlist&event=${encodeURIComponent(ev.slug)}`} className={actionClass}>
              <Icon name="group" />
              View people
            </Link>
          )}
          {base && (
            <>
              <button type="button" onClick={copyLink} className={actionClass}>
                <Icon name="content_copy" />
                Copy sign-up link
              </button>
              <a href={link} target="_blank" rel="noreferrer" className={actionClass}>
                <Icon name="open_in_new" />
                Open sign-up page
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </>
          )}
        </div>
        {!base && (
          <p className="mt-2 body-md text-xs text-on-surface-variant">
            The public site address is not configured here, so there is no link to copy or open.
          </p>
        )}
        <p role="status" className="mt-2 break-all body-md text-sm text-primary-ink empty:mt-0">
          {copied}
        </p>
      </div>

      {children}
    </li>
  )
}

function failureText(err, fallback) {
  if (!(err instanceof ApiError)) return fallback
  return Object.values(err.details || {}).flat()[0] || err.message
}

function toForm(ev) {
  return {
    venue: ev.venue || '',
    starts_on: ev.starts_on || '',
    ends_on: ev.ends_on || '',
    time_label: ev.time_label || '',
    time_start: parseEventTime(ev.time_label).start,
    time_end: parseEventTime(ev.time_label).end,
    format_label: ev.format_label || '',
    description: ev.description || '',
    image_url: ev.image_url || '',
    capacity: ev.capacity ?? '',
    is_open_for_signup: ev.is_open_for_signup,
  }
}

export default function AdminEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [newEvent, setNewEvent] = useState(null)
  const [editing, setEditing] = useState(null) // { id, form }
  const [saving, setSaving] = useState(false)
  const pages = usePagination(events)
  const { hasAdminPermission } = useAuth()
  const canSeePeople = hasAdminPermission(PERM_SUBMISSIONS_MANAGE)

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventApi.adminList()
      setEvents(res.data || [])
      setError('')
    } catch (err) {
      setError(failureText(err, 'Could not load events'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  const save = async (action, fallback) => {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (err) {
      setError(failureText(err, fallback))
    } finally {
      setSaving(false)
    }
  }

  const addEvent = (e) => {
    e.preventDefault()
    save(async () => {
      const res = await eventApi.adminCreate({
        name: newEvent.name,
        ...(newEvent.capacity ? { capacity: Number(newEvent.capacity) } : {}),
      })
      pages.reveal(res.data.id)
      await loadEvents()
      setNewEvent(null)
      setNotice(`${res.data.name} was added. Its sign-up page is /tickets/${res.data.slug}.`)
    }, 'The event was not added.')
  }

  const updateEvent = (e, ev) => {
    e.preventDefault()
    const { time_start: _start, time_end: _end, ...form } = editing.form
    save(async () => {
      await eventApi.adminUpdate(ev.id, {
        ...form,
        starts_on: form.starts_on || null,
        ends_on: form.ends_on || null,
        capacity: form.capacity === '' ? null : Number(form.capacity),
      })
      await loadEvents()
      setEditing(null)
      setNotice(`${ev.name} was updated. The public pages now show these details.`)
    }, 'The event was not updated.')
  }

  const setField = (key, value) =>
    setEditing((current) => {
      const form = { ...current.form, [key]: value }
      // The wording the public reads is built from the two pickers.
      if (key === 'time_start' || key === 'time_end') form.time_label = formatEventTime(form.time_start, form.time_end)
      return { ...current, form }
    })
  // Venues already used, offered as suggestions so the same place is not spelt two ways.
  const venues = [...new Set(events.map((ev) => ev.venue).filter(Boolean))]

  const retry = () => {
    setError('')
    setLoading(true)
    loadEvents()
  }

  const toggleNewEvent = () => setNewEvent(newEvent ? null : { name: '', capacity: '' })
  const isEmpty = !loading && !error && events.length === 0
  // With nothing to show, the one "Add event" button sits in the empty state instead of the header.
  const addInEmptyState = isEmpty && !newEvent

  const addButton = (
    <button
      type="button"
      onClick={toggleNewEvent}
      className={`${newEvent ? plainButton : mainButton} inline-flex items-center justify-center gap-2`}
    >
      <Icon name={newEvent ? 'close' : 'add'} />
      {newEvent ? 'Cancel' : 'Add event'}
    </button>
  )

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="headline-lg text-primary mb-2">Events</h1>
          <p className="body-md text-on-surface-variant max-w-xl">
            Add events and set what the public sees about them. The people who signed up are under Submissions.
          </p>
        </div>
        {!addInEmptyState && <div className="flex shrink-0 flex-col">{addButton}</div>}
      </div>

      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="body-md text-error">{error}</p>
          {!loading && events.length === 0 && (
            <button type="button" onClick={retry} className={plainButton}>
              Try again
            </button>
          )}
        </div>
      )}
      {notice && <p role="status" className="mb-4 p-3 rounded-lg bg-primary-fixed/15 body-md">{notice}</p>}

      {newEvent && (
        <form aria-labelledby="new-event-title" className="admin-panel mb-6 p-4 pb-6 sm:p-6" onSubmit={addEvent}>
          <h2 id="new-event-title" className="headline-sm text-primary">New event</h2>
          <p id="new-event-help" className="mb-4 mt-1 body-md text-sm text-on-surface-variant">
            Start with a name. Set the date, venue, time and format with Edit details once it is saved.
          </p>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <label className={labelClass}>
              Event name
              <input
                required
                autoFocus
                aria-describedby="new-event-help"
                minLength={3}
                maxLength={200}
                value={newEvent.name}
                onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Places (optional)
              <input
                type="number"
                min={1}
                value={newEvent.capacity}
                onChange={(e) => setNewEvent({ ...newEvent, capacity: e.target.value })}
                className={inputClass}
              />
            </label>
          </div>
          <button type="submit" disabled={saving} className={`${mainButton} mt-4 w-full sm:w-auto`}>
            {saving ? 'Adding…' : 'Save event'}
          </button>
        </form>
      )}

      {loading ? (
        <div role="status">
          <p className="body-md text-on-surface-variant mb-3">Loading events…</p>
          <div aria-hidden="true" className="admin-panel h-48 animate-pulse" />
        </div>
      ) : addInEmptyState ? (
        <div className="admin-panel flex flex-col items-center gap-3 px-4 py-10 text-center">
          <span className="flex bg-forest-deep p-3 text-primary-fixed">
            <Icon name="event" className="text-4xl" />
          </span>
          <h2 className="headline-sm text-primary">No events yet.</h2>
          <p className="body-md max-w-md text-on-surface-variant">
            Add your first event to get its sign-up page, then set the date, venue, time and format.
          </p>
          {addButton}
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-6">
            {pages.items.map((ev) => (
              <EventCard
                key={ev.id}
                ev={ev}
                canSeePeople={canSeePeople}
                isEditing={editing?.id === ev.id}
                onToggleEdit={() => setEditing(editing?.id === ev.id ? null : { id: ev.id, form: toForm(ev) })}
              >
                {editing?.id === ev.id && (
                  <form
                    aria-label="Edit event details"
                    className="border-t-4 border-forest px-4 pb-8 pt-4 sm:px-6"
                    onSubmit={(e) => updateEvent(e, ev)}
                  >
                    {FIELD_GROUPS.map(([legend, fields]) => (
                      <fieldset key={legend} className="mb-6 min-w-0">
                        <legend className="section-eyebrow mb-3">{legend}</legend>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {fields.map(([label, key, type, max, hint]) => (
                            <label key={key} className={`${labelClass} ${key === 'venue' ? 'sm:col-span-2' : ''}`}>
                              {label}
                              {type === 'select' ? (
                                <select value={editing.form[key]} onChange={(e) => setField(key, e.target.value)} className={inputClass}>
                                  <option value="">Not set</option>
                                  {/* wording typed before there was a list stays selectable */}
                                  {[...new Set([...FORMATS, editing.form[key]].filter(Boolean))].map((option) => (
                                    <option key={option} value={option}>{option}</option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={type}
                                  min={
                                  type === 'number'
                                    ? 1
                                    : key === 'ends_on'
                                      ? editing.form.starts_on || undefined
                                      : key === 'time_end'
                                        ? editing.form.time_start || undefined
                                        : undefined
                                }
                                list={key === 'venue' ? 'event-venues' : undefined}
                                disabled={key === 'time_end' && !editing.form.time_start}
                                  maxLength={max}
                                  placeholder={hint}
                                  value={editing.form[key]}
                                  onChange={(e) => setField(key, e.target.value)}
                                  className={inputClass}
                                />
                              )}
                            </label>
                          ))}
                          {fields.some(([, key]) => key === 'capacity') && (
                            <label className="flex items-center gap-2 label-md text-on-surface-variant text-xs sm:self-end sm:pb-3">
                              <input
                                type="checkbox"
                                checked={editing.form.is_open_for_signup}
                                onChange={(e) => setField('is_open_for_signup', e.target.checked)}
                              />
                              Open for sign-up
                            </label>
                          )}
                        </div>
                        {fields.some(([, key]) => key === 'venue') && (
                          <>
                            <datalist id="event-venues">
                              {venues.map((venue) => (
                                <option key={venue} value={venue} />
                              ))}
                            </datalist>
                            {editing.form.time_label && !editing.form.time_start && (
                              <p className="mt-2 text-xs text-on-surface-variant">
                                The public now reads “{editing.form.time_label}”. Picking a time replaces it.
                              </p>
                            )}
                          </>
                        )}
                      </fieldset>
                    ))}
                    <fieldset className="mb-6 min-w-0">
                      <legend className="section-eyebrow mb-3">What the public sees</legend>
                      <div className="grid gap-4">
                        <ImageUploadField
                          label="Event image"
                          folder="events"
                          previewUrl={editing.form.image_url}
                          onChange={({ url }) => setField('image_url', url)}
                        />
                        <label className={labelClass}>
                          About this event
                          <textarea
                            rows={4}
                            maxLength={1000}
                            value={editing.form.description}
                            onChange={(e) => setField('description', e.target.value)}
                            className={inputClass}
                          />
                        </label>
                      </div>
                    </fieldset>
                    <button type="submit" disabled={saving} className={`${mainButton} w-full sm:w-auto`}>
                      {saving ? 'Saving…' : 'Save details'}
                    </button>
                  </form>
                )}
              </EventCard>
            ))}
          </ul>
          <Pager meta={pages.meta} onPage={pages.setPage} />
        </>
      )}
    </div>
  )
}
