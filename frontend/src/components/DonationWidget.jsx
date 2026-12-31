import { useState } from 'react'
import { ApiError, paymentsApi } from '../api/client'
import HoneypotField from './HoneypotField'
import { useTurnstile } from './useTurnstile.jsx'
import { FormField, FormInput } from './forms/FormField'
import { isValidEmail, unsafeTextError, validatePersonName } from '../utils/formValidation'

const PRESET_AMOUNTS = [50, 100, 200, 500]

export default function DonationWidget({ isModal = false }) {
  const [selectedPreset, setSelectedPreset] = useState(null)
  const [customAmount, setCustomAmount] = useState('')
  const [donorName, setDonorName] = useState('')
  const [donorEmail, setDonorEmail] = useState('')
  const [message, setMessage] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()

  const resolveAmount = () => {
    if (selectedPreset != null) return selectedPreset
    const n = parseFloat(customAmount)
    return Number.isFinite(n) ? n : null
  }

  const validate = () => {
    const err = {}
    const amount = resolveAmount()
    if (!amount || amount < 1) err.amount = 'Choose or enter an amount (min 1 GHS).'
    if (amount > 50000) err.amount = 'Maximum donation is 50,000 GHS.'
    if (validatePersonName(donorName, 'Name')) err.donorName = validatePersonName(donorName, 'Name')
    if (!isValidEmail(donorEmail)) err.donorEmail = 'Enter a valid email.'
    if (unsafeTextError(message)) err.message = unsafeTextError(message)
    setFieldErrors(err)
    return Object.keys(err).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setError('')
    setSubmitting(true)
    try {
      const res = await paymentsApi.donate({
        amount: String(resolveAmount()),
        donor_name: donorName.trim(),
        donor_email: donorEmail.trim(),
        message: message.trim(),
        website: honeypot,
      }, { turnstileToken: getToken() })
      const url = res.data?.authorization_url
      if (!url) {
        setError('Could not start checkout. Please try again.')
        return
      }
      window.location.href = url
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'We could not process your donation right now. Please try again later.',
      )
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  return (
    <div className={`w-full ${isModal ? '' : 'max-w-lg mx-auto lg:mx-0'} text-left`}>
      {!isModal && (
        <>
          <p className="label-md text-on-primary-fixed uppercase tracking-widest mb-2 font-black opacity-90">
            Support the cause
          </p>
          <h3 className="text-xl md:text-2xl font-headline text-on-primary-fixed uppercase mb-4">
            Donate to Ummah Tech Fest
          </h3>
          <p className="body-md text-on-primary-fixed-variant mb-8 opacity-90 text-sm">
            Your gift helps pay for food, souvenirs, banners and media coverage at Ummah Tech Fest Ghana 2027.
          </p>
        </>
      )}

      {isModal && (
        <div className="mb-6 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-fixed/10 rounded-sm border border-primary-ink/20 mb-3 mx-auto sm:mx-0">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed animate-pulse shadow-[0_0_10px_#A8E01F]" />
            <span className="text-[10px] font-black text-primary-ink uppercase tracking-[0.2em]">Support the cause</span>
          </div>
          <h2 id="donation-modal-title" className="text-2xl md:text-4xl font-headline text-primary uppercase leading-[0.9] mb-3">
            Empower the <br /> <span className="text-primary-ink italic font-black">Next Generation</span>
          </h2>
          <p className="text-on-surface-variant text-[13px] md:text-base max-w-xs opacity-70 leading-relaxed font-medium">
            Your gift helps pay for food, souvenirs, banners and media coverage at Ummah Tech Fest Ghana 2027.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
        <HoneypotField value={honeypot} onChange={setHoneypot} />
        {error && (
          <div className="p-5 rounded-2xl bg-error/10 border border-error/20 flex items-center gap-4 animate-in slide-in-from-top-4" role="alert">
            <span className="material-symbols-outlined text-error text-2xl font-bold">warning</span>
            <p className="text-sm font-bold text-error uppercase tracking-tight">{error}</p>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="label-md text-on-surface-variant font-black uppercase tracking-[0.15em] text-[11px] opacity-60">Select Amount (GHS)</span>
            {selectedPreset && <span className="text-primary-ink text-xs font-black animate-in fade-in zoom-in">Excellent choice!</span>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-3">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setSelectedPreset(amt)
                  setCustomAmount('')
                  setFieldErrors((f) => ({ ...f, amount: '' }))
                }}
                className={`group relative px-4 py-3 md:py-4 rounded-xl label-md font-black transition-all duration-500 border-2 overflow-hidden ${
                  selectedPreset === amt
                    ? 'bg-primary-fixed border-primary-ink text-on-primary-fixed shadow-[0_15px_30px_rgba(168,224,31,0.25)] scale-105'
                    : 'bg-surface-container-high/30 border-outline-variant/10 text-primary hover:border-primary-ink/40 hover:bg-primary-fixed/5'
                }`}
              >
                <span className="relative z-10">{amt}</span>
                {selectedPreset === amt && (
                  <span className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-50" />
                )}
              </button>
            ))}
          </div>
          {fieldErrors.amount && (
            <p className="text-[10px] font-black text-error uppercase tracking-widest pl-1" role="alert">{fieldErrors.amount}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <FormField label="Custom amount" htmlFor="donate-custom" error={fieldErrors.amount ? '' : undefined}>
            <FormInput
              id="donate-custom"
              type="number"
              min="1"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value)
                setSelectedPreset(null)
                setFieldErrors((f) => ({ ...f, amount: '' }))
              }}
              className="!bg-surface-container-high/30 !border-outline-variant/10 !rounded-xl !py-2.5 md:!py-3 focus:!border-primary-ink focus:!bg-surface-container-high/50 transition-all text-xs md:text-sm"
            />
          </FormField>

          <FormField label="Full Name" htmlFor="donate-name" required error={fieldErrors.donorName}>
            <FormInput
              id="donate-name"
              autoComplete="name"
              placeholder="Your Name"
              value={donorName}
              onChange={(e) => {
                setDonorName(e.target.value)
                setFieldErrors((f) => ({ ...f, donorName: '' }))
              }}
              className="!bg-surface-container-high/30 !border-outline-variant/10 !rounded-xl !py-2.5 md:!py-3 focus:!border-primary-ink focus:!bg-surface-container-high/50 transition-all text-xs md:text-sm"
            />
          </FormField>
        </div>

        <FormField label="Email Address" htmlFor="donate-email" required error={fieldErrors.donorEmail}>
          <FormInput
            id="donate-email"
            type="email"
            autoComplete="email"
            placeholder="hello@example.com"
            value={donorEmail}
            onChange={(e) => {
              setDonorEmail(e.target.value)
              setFieldErrors((f) => ({ ...f, donorEmail: '' }))
            }}
            className="!bg-surface-container-high/30 !border-outline-variant/10 !rounded-xl !py-2.5 md:!py-3 focus:!border-primary-ink focus:!bg-surface-container-high/50 transition-all text-xs md:text-sm"
          />
        </FormField>

        <div className="space-y-1.5 md:space-y-2">
          <span className="label-md text-on-surface-variant font-black uppercase tracking-[0.15em] text-[10px] md:text-[11px] opacity-60">Message (optional)</span>
          <textarea
            id="donate-message"
            placeholder="Share a word of encouragement..."
            className="w-full bg-surface-container-high/30 border border-outline-variant/10 rounded-xl py-3 px-5 text-primary outline-none focus:border-primary-ink focus:bg-surface-container-high/50 transition-all min-h-[80px] md:min-h-[100px] text-xs md:text-sm resize-none"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            aria-invalid={!!fieldErrors.message}
          />
          {fieldErrors.message && <p className="text-xs text-error" role="alert">{fieldErrors.message}</p>}
        </div>

        {turnstile}

        <button
          type="submit"
          disabled={submitting}
          className="group relative w-full bg-primary-fixed text-on-primary-fixed py-4 md:py-5 rounded-[1.5rem] md:rounded-[2rem] headline-sm font-black uppercase tracking-[0.2em] disabled:opacity-60 hover:shadow-[0_20px_40px_rgba(168,224,31,0.3)] hover:-translate-y-1.5 active:translate-y-0 transition-all duration-500 overflow-hidden"
        >
          <span className="relative z-10 flex items-center justify-center gap-4">
            {submitting ? (
              <>
                <span className="w-6 h-6 rounded-full border-3 border-on-primary-fixed/20 border-t-on-primary-fixed animate-spin" />
                Processing
              </>
            ) : (
              <>
                Donate
                <span className="material-symbols-outlined transition-transform group-hover:translate-x-2">arrow_forward</span>
              </>
            )}
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer" />
        </button>
      </form>
    </div>
  )
}
