import { Link, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { ApiError, paymentsApi } from '../api/client'
import { PUBLIC_URL } from '../config/appMode'

const ANIM_CSS = `
@keyframes dv-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes dv-pop { 0% { opacity: 0; transform: scale(.6); } 70% { transform: scale(1.08); } 100% { opacity: 1; transform: scale(1); } }
@keyframes dv-ring { from { opacity: .7; transform: scale(1); } to { opacity: 0; transform: scale(1.7); } }
.dv-rise { animation: dv-rise .6s cubic-bezier(.2,.7,.2,1) both; }
.dv-pop { animation: dv-pop .6s cubic-bezier(.2,.7,.2,1) .1s both; }
.dv-ring { animation: dv-ring 1.4s ease-out .5s 2 both; }
@media (prefers-reduced-motion: reduce) { .dv-rise, .dv-pop, .dv-ring { animation: none; } }
`

function formatAmount(amount, currency) {
  const n = Number(amount)
  if (amount === undefined || amount === null || amount === '' || !Number.isFinite(n) || n <= 0) return ''
  try {
    return new Intl.NumberFormat('en-GH', { style: 'currency', currency: currency || 'GHS', maximumFractionDigits: 2 }).format(n)
  } catch {
    return `${currency || ''} ${n.toFixed(2)}`.trim()
  }
}

function Shell({ children, dark = false }) {
  return (
    <main className={`${dark ? 'bg-forest-deep' : 'bg-[#f1f4ef]'} min-h-[70vh] pt-28 md:pt-36 pb-20 px-margin-mobile md:px-margin-desktop`}>
      <style>{ANIM_CSS}</style>
      <div className="max-w-xl mx-auto">{children}</div>
    </main>
  )
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest'

export default function DonateVerify() {
  const [searchParams] = useSearchParams()
  const reference = searchParams.get('reference') || ''
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [shareNote, setShareNote] = useState('')

  const check = useCallback(() => {
    if (!reference) {
      setError('We could not find a payment reference for this page.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    paymentsApi
      .verify(reference)
      .then((res) => setPayment(res.data || {}))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to verify your donation right now.'))
      .finally(() => setLoading(false))
  }, [reference])

  useEffect(() => {
    check()
  }, [check])

  const share = async () => {
    const url = PUBLIC_URL || window.location.origin
    const text = 'I just supported Ummah Tech Fest Ghana 2027, helping nurture tech talent within the Ummah.'
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Ummah Tech Fest Ghana 2027', text, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setShareNote('Link copied. Share it with someone who would love to join.')
    } catch (err) {
      if (err?.name !== 'AbortError') setShareNote(`Copy this link to share: ${url}`)
    }
  }

  if (loading) {
    return (
      <Shell>
        <div className="card-cut bg-white p-10 text-center" role="status" aria-live="polite">
          <span
            className="inline-block h-8 w-8 rounded-full border-4 border-forest/20 border-t-forest motion-safe:animate-spin"
            aria-hidden="true"
          />
          <p className="mt-4 font-headline font-bold text-forest">Confirming your donation</p>
          <p className="mt-1 text-sm text-on-surface-variant">This only takes a moment.</p>
        </div>
      </Shell>
    )
  }

  if (error) {
    return (
      <Shell>
        <div className="card-cut bg-white p-8 md:p-10 text-center" role="alert">
          <p className="section-eyebrow">We could not confirm yet</p>
          <h1 className="mt-2 font-headline font-bold text-2xl md:text-3xl text-forest">Something got in the way</h1>
          <p className="mt-3 text-on-surface-variant">{error}</p>
          <p className="mt-2 text-sm text-on-surface-variant">
            If you were charged, your donation is safe and will be recorded. Please try again shortly.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            {reference && (
              <button type="button" onClick={check} className={`btn-primary btn-cutout-corner ${focusRing}`}>
                Try again
              </button>
            )}
            <Link to="/" className={`btn-secondary ${focusRing}`}>
              Back to home
            </Link>
          </div>
        </div>
      </Shell>
    )
  }

  const status = payment?.status || ''

  if (status === 'success') {
    const amount = formatAmount(payment.amount, payment.currency)
    return (
      <Shell dark>
        <section className="card-cut bg-white p-8 md:p-12 text-center dv-rise" role="status" aria-live="polite">
          <div className="relative mx-auto h-20 w-20">
            <span className="dv-ring absolute inset-0 rounded-full border-2 border-primary-fixed" aria-hidden="true" />
            <span className="dv-pop relative flex h-20 w-20 items-center justify-center rounded-full bg-primary-fixed text-forest-deep">
              <span className="material-symbols-outlined text-4xl" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>
                favorite
              </span>
            </span>
          </div>
          <p className="section-eyebrow mt-8">Donation received</p>
          <h1 className="mt-2 font-headline font-bold text-3xl md:text-5xl leading-tight text-forest">
            JazakAllah khair<span className="text-forest-deep">.</span>
          </h1>
          {amount && (
            <p className="mt-4 inline-block bg-forest text-white font-technical font-bold tracking-wide px-4 py-1.5">
              {amount} received
            </p>
          )}
          <p className="mt-5 text-base md:text-lg text-on-surface-variant leading-relaxed">
            Your gift helps us nurture tech talent within the Ummah, and bring Ummah Tech Fest Ghana 2027 to
            students, builders and families who need it most. May Allah reward your generosity and bless you for it.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/tickets" className={`btn-primary btn-cutout-corner ${focusRing}`}>
              Claim your free seat
            </Link>
            <button type="button" onClick={share} className={`btn-secondary ${focusRing}`}>
              Share the good news
            </button>
          </div>
          <p className="mt-3 min-h-5 text-xs text-on-surface-variant" role="status" aria-live="polite">
            {shareNote}
          </p>
          <Link to="/" className={`mt-2 inline-block text-sm font-bold text-forest underline underline-offset-4 ${focusRing}`}>
            Back to home
          </Link>
        </section>
      </Shell>
    )
  }

  if (status === 'failed') {
    return (
      <Shell>
        <div className="card-cut bg-white p-8 md:p-10 text-center" role="status">
          <p className="section-eyebrow">Donation not completed</p>
          <h1 className="mt-2 font-headline font-bold text-2xl md:text-3xl text-forest">The payment did not go through</h1>
          <p className="mt-3 text-on-surface-variant">
            No worries, you have not been charged for this attempt. You are welcome to try again whenever you are ready.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/sponsor" className={`btn-primary btn-cutout-corner ${focusRing}`}>
              Try again
            </Link>
            <Link to="/" className={`btn-secondary ${focusRing}`}>
              Back to home
            </Link>
          </div>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="card-cut bg-white p-8 md:p-10 text-center" role="status" aria-live="polite">
        <p className="section-eyebrow">Almost there</p>
        <h1 className="mt-2 font-headline font-bold text-2xl md:text-3xl text-forest">We are confirming your donation</h1>
        <p className="mt-3 text-on-surface-variant">
          If you completed checkout, confirmation can take a short while. Please check again in a moment.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button type="button" onClick={check} className={`btn-primary btn-cutout-corner ${focusRing}`}>
            Check again
          </button>
          <Link to="/" className={`btn-secondary ${focusRing}`}>
            Back to home
          </Link>
        </div>
      </div>
    </Shell>
  )
}
