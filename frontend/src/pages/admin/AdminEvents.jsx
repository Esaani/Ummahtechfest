import { useCallback, useEffect, useState } from 'react'
import { ApiError, eventApi } from '../../api/client'

const FIELDS = [
  ['Venue', 'venue', 'text', 255, 'Shown on the Schedule page and the sign-up page'],
  ['Start date', 'starts_on', 'date'],
  ['End date (leave empty for one day)', 'ends_on', 'date'],
  ['Time, as the public should read it', 'time_label', 'text', 80, 'e.g. 1:30 - 4:00 PM GMT'],
  ['Format', 'format_label', 'text', 80, 'e.g. In person + online'],
  ['Places (empty for no limit)', 'capacity', 'number'],
]

const inputClass = 'bg-surface-container border border-outline-variant/40 rounded-lg px-3 py-2 body-md'
const plainButton =
  'px-3 py-2 rounded-lg label-md border border-outline-variant/30 text-on-surface-variant hover:bg-surface-bright/20'
const mainButton =
  'px-4 py-2 rounded-lg label-md bg-primary-fixed/15 text-primary-ink border border-primary-ink/30 font-bold disabled:opacity-50'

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
    format_label: ev.format_label || '',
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

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventApi.adminList()
      setEvents(res.data || [])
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
      await loadEvents()
      setNewEvent(null)
      setNotice(`${res.data.name} was added. Its sign-up page is /tickets/${res.data.slug}.`)
    }, 'The event was not added.')
  }

  const updateEvent = (e, ev) => {
    e.preventDefault()
    const { form } = editing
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

  const setField = (key, value) => setEditing((current) => ({ ...current, form: { ...current.form, [key]: value } }))

  return (
    <div>
      <h1 className="headline-lg text-primary mb-2">Events</h1>
      <p className="body-md text-on-surface-variant mb-6 max-w-2xl">
        Add events and set what the public sees about them. The people who signed up are under Submissions.
      </p>

      {error && <p role="alert" className="body-md text-error mb-4">{error}</p>}
      {notice && <p role="status" className="mb-4 p-3 rounded-lg bg-primary-fixed/15 body-md">{notice}</p>}

      <button
        type="button"
        onClick={() => setNewEvent(newEvent ? null : { name: '', capacity: '' })}
        className={`${plainButton} mb-4`}
      >
        {newEvent ? 'Cancel' : 'Add event'}
      </button>

      {newEvent && (
        <form className="flex flex-wrap items-end gap-4 mb-6 p-4 border border-outline-variant/30 rounded-xl" onSubmit={addEvent}>
          <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
            Event name
            <input
              required
              minLength={3}
              maxLength={200}
              value={newEvent.name}
              onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
              className={`${inputClass} w-72 max-w-full`}
            />
          </label>
          <label className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
            Places (optional)
            <input
              type="number"
              min={1}
              value={newEvent.capacity}
              onChange={(e) => setNewEvent({ ...newEvent, capacity: e.target.value })}
              className={`${inputClass} w-32`}
            />
          </label>
          <button type="submit" disabled={saving} className={mainButton}>
            {saving ? 'Adding…' : 'Save event'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="body-md text-on-surface-variant">Loading events…</p>
      ) : events.length === 0 ? (
        !error && <p className="body-md text-on-surface-variant">No events yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {events.map((ev) => (
            <li key={ev.id} aria-label={ev.name} className="p-4 border border-outline-variant/30 rounded-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="body-md font-bold">{ev.name}</h2>
                  <p className="body-md text-on-surface-variant text-sm">
                    {[ev.starts_on || 'No date yet', ev.venue || 'No venue yet', ev.time_label].filter(Boolean).join(' · ')}
                  </p>
                  <p className="body-md text-on-surface-variant text-sm">
                    {ev.confirmed_count} confirmed{ev.capacity ? ` of ${ev.capacity} places` : ''} · {ev.waitlist_count} on the waitlist
                    {!ev.is_open_for_signup && ' · sign-ups closed'}
                  </p>
                  <p className="body-md text-on-surface-variant text-xs mt-1">
                    Sign-up page: <code>/tickets/{ev.slug}</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing(editing?.id === ev.id ? null : { id: ev.id, form: toForm(ev) })}
                  className={plainButton}
                >
                  {editing?.id === ev.id ? 'Cancel edit' : 'Edit details'}
                </button>
              </div>

              {editing?.id === ev.id && (
                <form aria-label="Edit event details" className="grid sm:grid-cols-2 gap-4 mt-4" onSubmit={(e) => updateEvent(e, ev)}>
                  {FIELDS.map(([label, key, type, max, hint]) => (
                    <label key={key} className="flex flex-col gap-1 label-md text-on-surface-variant text-xs">
                      {label}
                      <input
                        type={type}
                        min={type === 'number' ? 1 : undefined}
                        maxLength={max}
                        placeholder={hint}
                        value={editing.form[key]}
                        onChange={(e) => setField(key, e.target.value)}
                        className={inputClass}
                      />
                    </label>
                  ))}
                  <label className="flex items-center gap-2 label-md text-on-surface-variant text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={editing.form.is_open_for_signup}
                      onChange={(e) => setField('is_open_for_signup', e.target.checked)}
                    />
                    Open for sign-up
                  </label>
                  <div className="sm:col-span-2">
                    <button type="submit" disabled={saving} className={mainButton}>
                      {saving ? 'Saving…' : 'Save details'}
                    </button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
