import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ApiError, outreachApi } from '../api/client'

const RESULT = {
  confirmed: 'You are confirmed. We look forward to seeing you, in sha Allah.',
  waiting: 'Thank you. All places are taken at the moment, so you are still on the waitlist. We will email you if one opens.',
  declined: 'Thank you for telling us. We will not ask again.',
}

/** Reached from the personal link in the "will you be joining us?" email. Nothing is recorded until a button is pressed. */
export default function Rsvp() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [invite, setInvite] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    outreachApi.getRsvp(token)
      .then((res) => setInvite(res.data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'We could not open this link. Please try again.'))
  }, [token])

  const answer = async (attending) => {
    setSending(true)
    setError('')
    try {
      const res = await outreachApi.sendRsvp({ token, attending })
      setInvite(res.data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Your answer was not saved. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="pt-32 pb-20 px-margin-mobile md:px-margin-desktop max-w-xl mx-auto text-center">
      {error && <p className="mb-6 p-4 rounded-sm bg-error/10 border border-error/30" role="alert">{error}</p>}
      {!invite && !error && <p className="body-lg text-on-surface-variant">Loading…</p>}
      {invite && (
        <>
          <h1 className="headline-lg text-primary mb-4">{invite.event_name}</h1>
          {invite.event_when && <p className="body-md text-on-surface-variant mb-6">{invite.event_when}</p>}
          {invite.result ? (
            <p className="body-lg mb-6" role="status">{RESULT[invite.result]}</p>
          ) : (
            <p className="body-lg mb-6">{invite.first_name}, will you be joining us?</p>
          )}
          {invite.open ? (
            <div className="flex flex-wrap justify-center gap-4">
              <button type="button" disabled={sending} onClick={() => answer(true)} className="btn-primary px-8 py-3 rounded-sm disabled:opacity-50">
                Yes, I&apos;m coming
              </button>
              <button type="button" disabled={sending} onClick={() => answer(false)} className="btn-secondary px-8 disabled:opacity-50">
                No, I can&apos;t
              </button>
            </div>
          ) : (
            <p className="body-md text-on-surface-variant">Replies for this event are closed.</p>
          )}
        </>
      )}
    </main>
  )
}
