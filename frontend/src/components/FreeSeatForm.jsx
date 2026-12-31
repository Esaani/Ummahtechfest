import { useState } from 'react'
import { ApiError, outreachApi } from '../api/client'
import HoneypotField from './HoneypotField'
import { useTurnstile } from './useTurnstile'
import { FormField, FormInput, FormSelect } from './forms/FormField'
import { validateWaitlist } from '../utils/formValidation'

const ATTENDEE_TYPES = [
  { value: 'student', label: 'Student' },
  { value: 'professional', label: 'Young professional' },
  { value: 'founder', label: 'Founder' },
  { value: 'community_leader', label: 'Community leader' },
  { value: 'other', label: 'Other' },
]

const ATTENDANCE_MODES = [
  { value: 'in_person', label: 'In person' },
  { value: 'online', label: 'Online' },
]

const EMPTY = { full_name: '', email: '', phone: '', attendee_type: 'student', attendance_mode: 'in_person', organisation: '' }

/** "Register now" form for the free General Attendee Pass. Success is shown only after the server confirms. */
export default function FreeSeatForm({ eventSlug = '' }) {
  const [form, setForm] = useState(EMPTY)
  const [honeypot, setHoneypot] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validateWaitlist(form)
    if (Object.keys(errs).length) {
      setFieldErrors(errs)
      return
    }
    setFieldErrors({})
    setError('')
    setSubmitting(true)
    try {
      await outreachApi.submitTicketWaitlist(
        {
          ...form,
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          website: honeypot,
          ...(eventSlug ? { event: eventSlug } : {}),
        },
        { turnstileToken: getToken() },
      )
      setSubmittedEmail(form.email.trim())
    } catch (err) {
      const d = err instanceof ApiError ? err.details : null
      if (d && typeof d === 'object' && (d.email || d.phone || d.full_name)) {
        setFieldErrors({ email: d.email?.[0], phone: d.phone?.[0], full_name: d.full_name?.[0] })
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to register right now. Please try again.')
      }
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  return (
    <div className="card-cut bg-surface-container-low border border-outline-variant/40 p-6 md:p-8">
      <h2 className="font-headline text-2xl font-bold text-primary mb-6">Register now</h2>
      {submittedEmail ? (
        <div className="text-center py-8" role="status">
          <span className="material-symbols-outlined text-primary-ink text-5xl mb-3" aria-hidden="true">check_circle</span>
          <p className="font-headline text-xl font-bold text-primary mb-2">You&apos;re on the list</p>
          <p className="text-sm text-on-surface-variant">
            We&apos;ve sent a confirmation to <strong>{submittedEmail}</strong>. Nearer the date we&apos;ll email you to confirm that you&apos;re coming.
          </p>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          {error && <p className="p-3 bg-error/10 border border-error/30 text-sm" role="alert">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField label="Full name" htmlFor="seat-name" required error={fieldErrors.full_name}>
              <FormInput id="seat-name" autoComplete="name" placeholder="Your full name" value={form.full_name} onChange={set('full_name')} hasError={!!fieldErrors.full_name} />
            </FormField>
            <FormField label="Email" htmlFor="seat-email" required error={fieldErrors.email}>
              <FormInput id="seat-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} hasError={!!fieldErrors.email} />
            </FormField>
            <FormField label="Phone number" htmlFor="seat-phone" error={fieldErrors.phone}>
              <FormInput id="seat-phone" type="tel" autoComplete="tel" placeholder="+233 …" value={form.phone} onChange={set('phone')} hasError={!!fieldErrors.phone} />
            </FormField>
            <FormField label="I am a…" htmlFor="seat-type">
              <FormSelect id="seat-type" value={form.attendee_type} onChange={set('attendee_type')}>
                {ATTENDEE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </FormSelect>
            </FormField>
            <FormField label="How will you attend?" htmlFor="seat-mode">
              <FormSelect id="seat-mode" value={form.attendance_mode} onChange={set('attendance_mode')}>
                {ATTENDANCE_MODES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </FormSelect>
            </FormField>
            <FormField label="School or organisation" htmlFor="seat-org">
              <FormInput id="seat-org" autoComplete="organization" placeholder="Optional" value={form.organisation} onChange={set('organisation')} />
            </FormField>
          </div>
          {turnstile}
          <button type="submit" disabled={submitting} className="w-full btn-primary py-4 disabled:opacity-60">
            {submitting ? 'Registering…' : 'Register for free'}
          </button>
        </form>
      )}
    </div>
  )
}
