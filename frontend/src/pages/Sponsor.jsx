import { useEffect, useMemo, useState } from 'react'
import { useTurnstile } from '../components/useTurnstile'
import { ApiError, cmsApi, outreachApi } from '../api/client'
import HoneypotField from '../components/HoneypotField'
import ChoiceCards from '../components/forms/ChoiceCards'
import { FormField, FormInput, FormTextarea } from '../components/forms/FormField'
import { validateSponsorInquiry } from '../utils/formValidation'
import { cmsMediaUrl } from '../utils/mediaUrl'

const FALLBACK_TIERS = [
  { value: 'diamond', label: 'Diamond Sponsor', description: 'Premier visibility · main stage & branding' },
  { value: 'gold', label: 'Gold Sponsor', description: 'Strong presence · keynote & premium booth' },
  { value: 'silver', label: 'Silver Sponsor', description: 'Solid exposure · standard booth package' },
  { value: 'custom', label: 'Custom Sponsorship', description: 'Tailored package — tell us your goals' },
]

const FALLBACK_COLUMNS = [
  { slug: 'silver', name: 'Silver', price_display: '₵5,000', highlight_column: false },
  { slug: 'gold', name: 'Gold', price_display: '₵15,000', highlight_column: true },
  { slug: 'diamond', name: 'Diamond', price_display: '₵35,000', highlight_column: false },
]

const FALLBACK_ROWS = [
  { label: 'Exhibition Booth Size', values: { silver: '3×3m Standard', gold: '6×3m Premium', diamond: '9×6m Custom Island' } },
  { label: 'Speaking Slot', values: { silver: '✕', gold: '15 Min Keynote', diamond: '30 Min + Panel' } },
  { label: 'Logo Placement', values: { silver: 'Marketing Assets', gold: 'Premium Assets', diamond: 'Primary Branding' } },
  { label: 'VIP Tickets', values: { silver: '2', gold: '5', diamond: '15' } },
  { label: 'Talent Access', values: { silver: '✕', gold: '✔', diamond: '✔' } },
]

const WHY_SPONSOR = [
  { icon: 'groups', title: 'Reach decision-makers', text: 'Connect with CTOs, founders, and policymakers across West Africa.' },
  { icon: 'campaign', title: 'Brand visibility', text: 'Showcase your company across event media and our tech community channels.' },
  { icon: 'school', title: 'Talent pipeline', text: 'Meet developers and engineers aligned with modern, ethical product stacks.' },
]

const NEXT_STEPS = [
  'We review your goals and tier interest within one business day.',
  'A partnerships lead schedules a short call or email follow-up.',
  'We send a tailored sponsorship proposal for Ghana 2027.',
]

export default function Sponsor() {
  const [tiers, setTiers] = useState(FALLBACK_TIERS)
  const [columns, setColumns] = useState(FALLBACK_COLUMNS)
  const [tableRows, setTableRows] = useState(FALLBACK_ROWS)
  const [heroImage, setHeroImage] = useState(null)
  const [heroStat, setHeroStat] = useState({ value: '5,000+', label: 'Targeted Tech Professionals' })
  const [cmsLoading, setCmsLoading] = useState(true)
  const [form, setForm] = useState({
    full_name: '',
    company_name: '',
    email: '',
    tier_interest: 'gold',
    requirements: '',
  })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()
  const [submitted, setSubmitted] = useState(false)
  const [honeypot, setHoneypot] = useState('')

  useEffect(() => {
    cmsApi
      .publicSponsorship()
      .then((res) => {
        const data = res.data || {}
        if (data.inquiry_tiers?.length) {
          setTiers(
            data.inquiry_tiers.map((t) => ({
              value: t.value,
              label: t.label,
              description: t.description || '',
            })),
          )
          if (!data.inquiry_tiers.some((t) => t.value === form.tier_interest)) {
            setForm((f) => ({ ...f, tier_interest: data.inquiry_tiers[0].value }))
          }
        }
        if (data.comparison_columns?.length) setColumns(data.comparison_columns)
        if (data.comparison_rows?.length) setTableRows(data.comparison_rows)
        if (data.hero) {
          setHeroImage(cmsMediaUrl(data.hero.hero_image_url, ''))
          setHeroStat({
            value: data.hero.stat_value || '5,000+',
            label: data.hero.stat_label || 'Targeted Tech Professionals',
          })
        }
      })
      .catch(() => {
        outreachApi
          .options()
          .then((res) => {
            if (res.data?.sponsor_tiers?.length) {
              setTiers(
                res.data.sponsor_tiers.map((t) => ({
                  ...t,
                  description: FALLBACK_TIERS.find((f) => f.value === t.value)?.description || '',
                })),
              )
            }
          })
          .catch(() => {})
      })
      .finally(() => setCmsLoading(false))
  }, [])

  const selectedTier = useMemo(
    () => tiers.find((t) => t.value === form.tier_interest) || tiers[0],
    [tiers, form.tier_interest],
  )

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
      await outreachApi.submitSponsorInquiry({ ...form, website: honeypot }, { turnstileToken: getToken() })
      setSubmitted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send inquiry. Please try again.')
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  const stats = [
    heroStat?.value && { value: heroStat.value, label: heroStat.label },
    tiers.length > 0 && { value: String(tiers.length), label: tiers.length === 1 ? 'sponsorship tier' : 'sponsorship tiers' },
    { value: 'Jan 15–17', label: '2027' },
    { value: 'Accra', label: 'Ghana' },
  ].filter(Boolean)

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
            Empower the future of <span className="text-primary-fixed">Muslim tech</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-2xl mx-auto">
            Join us in Accra for West Africa&apos;s most influential gathering of Muslim technologists, innovators, and entrepreneurs.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <a className="btn-primary w-full sm:w-auto text-center" href="#inquiry">Sponsor inquiry</a>
            <a className="w-full sm:w-auto text-center border border-white/70 text-white hover:bg-white hover:text-forest-deep transition-colors px-8 py-4 font-technical font-bold uppercase tracking-widest" href="#tiers">View tiers</a>
          </div>
        </div>
      </section>

      {/* Lime at-a-glance band */}
      <section className="bg-primary-fixed py-10 md:py-14" aria-label="Event at a glance">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {stats.map((st) => (
            <div key={st.label} className="card-cut bg-white px-5 py-6 text-center">
              <p className="font-headline text-2xl md:text-4xl font-bold text-primary">{st.value}</p>
              <p className="mt-1 text-xs md:text-sm text-on-surface-variant">{st.label}</p>
            </div>
          ))}
        </div>
      </section>

      {submitted && (
        <section className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop mt-12">
          <div className="card-cut bg-white border border-primary-fixed p-8 text-center">
            <span className="material-symbols-outlined text-primary-ink text-5xl mb-4">check_circle</span>
            <h2 className="font-headline text-xl font-bold text-primary mb-2">Inquiry received</h2>
            <p className="text-sm text-on-surface-variant">Our sponsorship team will contact you within 24 hours.</p>
          </div>
        </section>
      )}

      {/* What partners get */}
      <section className="bg-surface-container-high py-16 md:py-24">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-10 md:mb-14">
            <p className="section-eyebrow">What partners get</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-primary">Visibility that matters</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WHY_SPONSOR.map((item) => (
              <div key={item.title} className="card-cut bg-white p-8 text-center">
                <span className="material-symbols-outlined text-primary-ink text-3xl mb-3">{item.icon}</span>
                <h3 className="font-headline text-lg font-bold text-primary mb-2">{item.title}</h3>
                <p className="text-sm text-on-surface-variant">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tiers */}
      <section className="bg-white py-16 md:py-24" id="tiers">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-10 md:mb-14">
            <p className="section-eyebrow">Packages</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-primary">Sponsorship tiers</h2>
          </div>
          {cmsLoading ? (
            <p className="text-center text-sm text-on-surface-variant">Loading tiers…</p>
          ) : (
            <div className="overflow-x-auto no-scrollbar pb-4">
              <table className="w-full border-collapse border border-outline-variant/40 min-w-[800px]">
                <thead>
                  <tr className="bg-forest text-white text-left">
                    <th className="p-6 font-headline text-lg font-bold">Benefits</th>
                    {columns.map((col) => (
                      <th
                        key={col.slug}
                        className={`p-6 text-center border-l border-white/15 ${col.highlight_column ? 'bg-forest-deep' : ''}`}
                      >
                        <div className={`font-headline text-lg font-bold uppercase ${col.highlight_column ? 'text-primary-fixed' : ''}`}>
                          {col.name}
                        </div>
                        {col.price_display && (
                          <div className="text-xs text-white/70 font-normal mt-1">{col.price_display}</div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-on-surface">
                  {tableRows.map((row) => (
                    <tr key={row.key || row.label} className="border-t border-outline-variant/30 hover:bg-surface transition-colors">
                      <td className="p-5 text-sm font-bold text-primary">{row.label}</td>
                      {columns.map((col) => (
                        <td
                          key={col.slug}
                          className={`p-5 text-center border-l border-outline-variant/30 text-sm ${
                            col.highlight_column ? 'bg-primary-fixed/15 font-bold text-primary' : ''
                          }`}
                        >
                          {row.values?.[col.slug] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Enquiry */}
      <section className="bg-background py-16 md:py-24" id="inquiry">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-12 lg:gap-16">
            <div>
              <h2 className="font-headline font-bold text-2xl md:text-3xl text-primary mb-2">Partnership enquiry</h2>
              <p className="text-sm text-on-surface-variant mb-8">
                Tell us about your company and sponsorship goals. Our team will follow up within 24 hours at the email you provide.
              </p>
        {error && <p className="mb-4 p-3 bg-error/10 body-md" role="alert">{error}</p>}
        <form className="space-y-6 relative" onSubmit={handleSubmit}>
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField label="Full name" htmlFor="full_name" required error={fieldErrors.full_name}>
              <FormInput
                id="full_name"
                autoComplete="name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                hasError={!!fieldErrors.full_name}
              />
            </FormField>
            <FormField label="Company" htmlFor="company_name" required error={fieldErrors.company_name}>
              <FormInput
                id="company_name"
                autoComplete="organization"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                hasError={!!fieldErrors.company_name}
              />
            </FormField>
            <div className="md:col-span-2">
              <FormField label="Work email" htmlFor="email" required error={fieldErrors.email}>
                <FormInput
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  hasError={!!fieldErrors.email}
                />
              </FormField>
            </div>
          </div>
          <FormField label="Sponsorship level" required>
            <ChoiceCards
              name="Sponsorship level"
              value={form.tier_interest}
              onChange={(v) => setForm({ ...form, tier_interest: v })}
              options={tiers}
              columns={2}
            />
          </FormField>
          <FormField label="Message" htmlFor="requirements" hint="Optional — booth needs, speaking interest, timeline, etc.">
            <FormTextarea
              id="requirements"
              rows={3}
              placeholder="Share anything helpful for our sponsorship team…"
              value={form.requirements}
              onChange={(e) => setForm({ ...form, requirements: e.target.value })}
            />
          </FormField>
          {turnstile}
          <button
            type="submit"
            disabled={submitting || submitted}
            className="w-full btn-primary py-4 disabled:opacity-60"
          >
            {submitting ? 'Sending…' : submitted ? 'Sent' : 'Send request'}
          </button>
        </form>
            </div>

            <aside className="space-y-8 lg:pt-14">
              <div className="card-cut bg-white border border-outline-variant/40 p-6">
                <p className="section-eyebrow mb-2">Selected tier</p>
                <p className="font-headline text-xl font-bold text-primary">{selectedTier?.label}</p>
                {selectedTier?.description && (
                  <p className="text-sm text-on-surface-variant mt-2">{selectedTier.description}</p>
                )}
              </div>
              <div>
                <h3 className="font-headline text-xl font-bold text-primary mb-3">What happens next</h3>
                <ol className="space-y-2 list-decimal list-inside text-sm text-on-surface-variant">
                  {NEXT_STEPS.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  )
}
