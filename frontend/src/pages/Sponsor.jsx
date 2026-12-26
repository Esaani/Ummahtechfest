import { useEffect, useState } from 'react'
import { useTurnstile } from '../components/useTurnstile'
import { ApiError, cmsApi, outreachApi } from '../api/client'
import DonationModal from '../components/DonationModal'
import HoneypotField from '../components/HoneypotField'
import { FormField, FormInput, FormSelect, FormTextarea } from '../components/forms/FormField'
import { validateSponsorInquiry } from '../utils/formValidation'
import { cmsMediaUrl } from '../utils/mediaUrl'

const FALLBACK_INTERESTS = [
  { value: 'community_partner', label: 'Community Partner' },
  { value: 'financial', label: 'Financial sponsorship' },
  { value: 'in_kind', label: 'In-kind support (venue, food, equipment)' },
  { value: 'media', label: 'Media partner' },
  { value: 'other', label: 'Something else' },
]

const GLANCE = [
  { value: '70–80', label: 'attendees in the room' },
  { value: '100+', label: 'joining online' },
  { value: '6+', label: 'speakers and facilitators' },
  { value: '1', label: 'hands-on AI workshop' },
]

const PARTNER_BENEFITS = [
  { title: 'Event banners', text: 'Your logo on our pull-up banners and photo backdrop at the venue.' },
  { title: 'Digital campaigns', text: 'Featured across our social media posts and speaker announcements.' },
  { title: 'Opening remarks', text: 'Recognised on stage during the opening ceremony.' },
  { title: 'Website', text: 'Your logo in the Partners & Supporters section of this site.' },
]

const EMPTY = { full_name: '', company_name: '', email: '', phone: '', tier_interest: 'community_partner', requirements: '' }

export default function Sponsor() {
  const [interests, setInterests] = useState(FALLBACK_INTERESTS)
  const [heroImage, setHeroImage] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [donateOpen, setDonateOpen] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()

  useEffect(() => {
    cmsApi
      .publicSponsorship()
      .then((res) => {
        const data = res.data || {}
        if (data.inquiry_tiers?.length) {
          setInterests(data.inquiry_tiers.map((t) => ({ value: t.value, label: t.label })))
          setForm((f) => (data.inquiry_tiers.some((t) => t.value === f.tier_interest) ? f : { ...f, tier_interest: data.inquiry_tiers[0].value }))
        }
        if (data.hero?.hero_image_url) setHeroImage(cmsMediaUrl(data.hero.hero_image_url, ''))
      })
      .catch(() => {})
  }, [])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validateSponsorInquiry(form)
    if (Object.keys(errs).length) {
      setFieldErrors(errs)
      return
    }
    setFieldErrors({})
    setError('')
    setSubmitting(true)
    try {
      await outreachApi.submitSponsorInquiry(
        { ...form, full_name: form.full_name.trim(), company_name: form.company_name.trim(), email: form.email.trim(), website: honeypot },
        { turnstileToken: getToken() },
      )
      setSubmitted(true)
    } catch (err) {
      const d = err instanceof ApiError ? err.details : null
      if (d && typeof d === 'object' && Object.keys(d).length) {
        setFieldErrors(Object.fromEntries(Object.entries(d).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)])))
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to send your enquiry. Please try again.')
      }
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  return (
    <main>
      {/* Hero band */}
      <section className="relative overflow-hidden bg-forest-deep text-white pt-28 md:pt-40 pb-16 md:pb-24">
        {heroImage && (
          <>
            <img src={heroImage} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-20" />
            <div className="absolute inset-0 bg-forest-deep/70" />
          </>
        )}
        <div className="relative max-w-3xl mx-auto px-margin-mobile text-center">
          <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">Partner with us</span>
          <h1 className="mt-6 font-headline font-bold text-4xl md:text-6xl leading-tight">
            Build it <span className="text-primary-fixed">with us</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-2xl mx-auto">
            Help us nurture tech talent within the Ummah to benefit all of humanity, and put your brand in front of Africa&apos;s next AI talent.
          </p>
        </div>
      </section>

      {/* Lime at-a-glance band */}
      <section className="bg-primary-fixed py-10 md:py-14" aria-label="Event at a glance">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {GLANCE.map((st) => (
            <div key={st.label} className="card-cut bg-white px-5 py-6 text-center">
              <p className="font-headline text-2xl md:text-4xl font-bold text-primary">{st.value}</p>
              <p className="mt-1 text-xs md:text-sm text-on-surface-variant">{st.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* What partners get */}
      <section className="bg-surface-container-high py-16 md:py-24">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-10 md:mb-14">
            <p className="section-eyebrow">What partners get</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-primary">Visibility that matters</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PARTNER_BENEFITS.map((item) => (
              <div key={item.title} className="card-cut bg-white p-7 text-center">
                <h3 className="font-headline text-lg font-bold text-primary mb-2">{item.title}</h3>
                <p className="text-sm text-on-surface-variant">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enquiry */}
      <section className="bg-white py-16 md:py-24" id="inquiry">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-12 lg:gap-16 items-center">
            <div>
              <h2 className="font-headline font-bold text-2xl md:text-3xl text-primary mb-6">Partnership enquiry</h2>
              {submitted ? (
                <div className="card-cut bg-surface border border-primary-fixed p-8 text-center" role="status">
                  <span className="material-symbols-outlined text-primary-ink text-5xl mb-3" aria-hidden="true">check_circle</span>
                  <h3 className="font-headline text-xl font-bold text-primary mb-2">Enquiry received</h3>
                  <p className="text-sm text-on-surface-variant">Thank you. Our partnerships team will reply to {form.email.trim()}.</p>
                </div>
              ) : (
                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                  <HoneypotField value={honeypot} onChange={setHoneypot} />
                  {error && <p className="p-3 bg-error/10 border border-error/30 text-sm" role="alert">{error}</p>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <FormField label="Contact name" htmlFor="sp-name" required error={fieldErrors.full_name}>
                      <FormInput id="sp-name" autoComplete="name" placeholder="Your name" value={form.full_name} onChange={set('full_name')} hasError={!!fieldErrors.full_name} />
                    </FormField>
                    <FormField label="Organisation" htmlFor="sp-company" required error={fieldErrors.company_name}>
                      <FormInput id="sp-company" autoComplete="organization" placeholder="Company or community" value={form.company_name} onChange={set('company_name')} hasError={!!fieldErrors.company_name} />
                    </FormField>
                    <FormField label="Email" htmlFor="sp-email" required error={fieldErrors.email}>
                      <FormInput id="sp-email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} hasError={!!fieldErrors.email} />
                    </FormField>
                    <FormField label="Phone" htmlFor="sp-phone" error={fieldErrors.phone}>
                      <FormInput id="sp-phone" type="tel" autoComplete="tel" placeholder="+233 …" value={form.phone} onChange={set('phone')} hasError={!!fieldErrors.phone} />
                    </FormField>
                    <FormField label="Interested in" htmlFor="sp-interest" error={fieldErrors.tier_interest}>
                      <FormSelect id="sp-interest" value={form.tier_interest} onChange={set('tier_interest')}>
                        {interests.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </FormSelect>
                    </FormField>
                  </div>
                  <FormField label="Message" htmlFor="sp-message">
                    <FormTextarea id="sp-message" rows={4} value={form.requirements} onChange={set('requirements')} />
                  </FormField>
                  {turnstile}
                  <button type="submit" disabled={submitting} className="w-full btn-primary py-4 disabled:opacity-60">
                    {submitting ? 'Sending…' : 'Send enquiry'}
                  </button>
                </form>
              )}
            </div>

            <aside className="text-center">
              <h3 className="font-headline text-3xl font-bold text-primary">
                Prefer to <span className="text-primary-ink">talk?</span>
              </h3>
              <div className="mt-5 space-y-1 text-sm text-on-surface">
                <p><a className="hover:underline" href="mailto:marketing@ummahtechfest.com">marketing@ummahtechfest.com</a></p>
                <p><a className="hover:underline" href="tel:+233204910490">+233 20 491 0490</a></p>
                <p><a className="hover:underline" href="tel:+233240863405">+233 24 086 3405</a></p>
              </div>
              <p className="mt-6 text-sm text-on-surface-variant">Or support the event directly:</p>
              <button
                type="button"
                onClick={() => setDonateOpen(true)}
                className="mt-3 btn-primary btn-cutout-corner px-8 py-3.5 text-xs font-bold uppercase tracking-widest"
              >
                Support via Paystack
              </button>
            </aside>
          </div>
        </div>
      </section>

      <DonationModal isOpen={donateOpen} onClose={() => setDonateOpen(false)} />
    </main>
  )
}
