import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { registrationsApi } from '../api/client'
import { isPageLive } from '../config/pages'

const FAQ = [
  {
    q: 'How do I register?',
    a: 'Create an account, choose a pass and complete your details. Paid passes are confirmed once payment goes through, and some passes are reviewed by our team before they are approved.',
  },
  {
    q: 'When will I receive my pass?',
    a: 'Your pass and joining details are sent to the email you register with. You can also check your registration status any time after signing in.',
  },
  {
    q: 'Who can I contact if I need help?',
    a: 'Use the contact details in the footer of this page and a member of the team will get back to you.',
  },
]

function priceLabel(pass) {
  const n = Number(pass.price_ghs)
  return Number.isFinite(n) && n > 0
    ? `GHS ${n.toLocaleString('en-GH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : 'Free'
}

function PassCard({ pass }) {
  // Registration itself lives behind /signup; while that page is gated, send people to the waitlist instead
  const signupLive = isPageLive('/signup')
  const open = pass.wired && pass.is_open_for_registration
  const features = Array.isArray(pass.features) ? pass.features : []
  return (
    <article className="card-cut bg-surface border border-primary-fixed/80 p-7 md:p-8 flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-headline text-xl md:text-2xl font-bold text-primary">{pass.name}</h3>
        <span className="shrink-0 bg-primary-fixed text-on-primary-fixed text-[10px] font-bold uppercase tracking-widest px-2.5 py-1">
          {pass.tag || priceLabel(pass)}
        </span>
      </div>
      {pass.description && <p className="mt-2 text-sm text-on-surface-variant">{pass.description}</p>}
      <p className="mt-5 font-headline text-3xl font-bold text-primary">{priceLabel(pass)}</p>
      {features.length > 0 && (
        <ul className="mt-5 space-y-2.5 flex-1">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-sm text-on-surface">
              <span className="material-symbols-outlined text-primary-ink text-lg leading-5" aria-hidden="true">check</span>
              {f}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8">
        {open && !signupLive ? (
          <Link
            to="/#tickets"
            className="bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim btn-cutout-corner w-full flex items-center justify-center py-3.5 text-xs font-bold uppercase tracking-widest transition-colors"
          >
            Join the waitlist
          </Link>
        ) : open ? (
          <Link
            to="/signup"
            className="bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim btn-cutout-corner w-full flex items-center justify-center py-3.5 text-xs font-bold uppercase tracking-widest transition-colors"
          >
            {pass.cta || 'Register'}
          </Link>
        ) : (
          <span className="w-full flex items-center justify-center py-3.5 text-xs font-bold uppercase tracking-widest bg-surface-container-high text-on-surface-variant">
            Opening soon
          </span>
        )}
      </div>
    </article>
  )
}

export default function Tickets() {
  const [passes, setPasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    registrationsApi
      .passTypes()
      .then((res) => setPasses((res.data || []).filter((p) => p.show_on_signup !== false)))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main>
      {/* Dark hero band */}
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-16 md:pb-24">
        <div className="max-w-3xl mx-auto px-margin-mobile text-center">
          <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">
            Tickets · Ghana 2027
          </span>
          <h1 className="mt-6 font-headline font-bold text-4xl md:text-6xl leading-tight">
            Claim your <span className="text-primary-fixed">seat</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-xl mx-auto">
            Register once and we will send your pass and joining details by email.
          </p>
        </div>
      </section>

      {/* Passes */}
      <section className="bg-background py-16 md:py-24">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-10 md:mb-14">
            <p className="section-eyebrow">Passes</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-primary">Choose your pass</h2>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto" aria-busy="true">
              {[0, 1].map((i) => (
                <div key={i} className="card-cut bg-surface-container-high h-72 animate-pulse" />
              ))}
            </div>
          ) : passes.length === 0 ? (
            <div className="card-cut bg-white border border-outline-variant/40 max-w-xl mx-auto p-10 text-center">
              <h3 className="font-headline text-xl font-bold text-primary">
                {failed ? 'We could not load the passes' : 'Passes will appear here soon'}
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant">
                {failed
                  ? 'Please refresh the page or try again in a moment.'
                  : 'Join the waitlist and we will tell you the moment registration opens.'}
              </p>
              {!failed && (
                <Link
                  to="/#tickets"
                  className="bg-primary-fixed text-on-primary-fixed btn-cutout-corner inline-flex mt-6 px-8 py-3.5 text-xs font-bold uppercase tracking-widest"
                >
                  Join the waitlist
                </Link>
              )}
            </div>
          ) : (
            <div
              className={`grid gap-6 mx-auto ${
                passes.length === 1
                  ? 'max-w-md'
                  : passes.length === 2
                    ? 'md:grid-cols-2 max-w-4xl'
                    : 'md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {passes.map((p) => (
                <PassCard key={p.id} pass={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FAQ on lime band */}
      <section className="bg-primary-fixed py-16 md:py-24">
        <div className="max-w-2xl mx-auto px-margin-mobile">
          <div className="text-center mb-10">
            <p className="section-eyebrow !text-on-primary-fixed">FAQ</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-on-primary-fixed">Good to know</h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group card-cut bg-white px-6 py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-headline font-bold text-primary">
                  {item.q}
                  <span className="material-symbols-outlined transition-transform group-open:rotate-180" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <p className="mt-3 text-sm text-on-surface-variant leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
