import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, outreachApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import HoneypotField from '../components/HoneypotField'
import { useTurnstile } from '../components/useTurnstile'
import SpeakerApplyGate from '../components/SpeakerApplyGate.jsx'
import ChoiceCards from '../components/forms/ChoiceCards'
import { FormField, FormInput, FormTextarea } from '../components/forms/FormField'
import RoleSelect, { roleToProfessionalTitle } from '../components/forms/RoleSelect'
import { validateSpeakerStep1, validateSpeakerStep2 } from '../utils/formValidation'
import {
  firstSpeakerApiErrorMessage,
  mapSpeakerApiErrors,
  speakerErrorStep,
} from '../utils/speakerApiErrors'

const DEFAULT_TRACKS = [
  { value: 'ethical_ai', label: 'Ethical AI' },
  { value: 'ummah_fintech', label: 'Ummah Fintech' },
  { value: 'web3_trust', label: 'Web3 & Trust' },
  { value: 'social_good', label: 'Tech for Social Good' },
  { value: 'global_connectivity', label: 'Global Connectivity' },
]

const DEFAULT_FORMATS = [
  { value: 'keynote', label: 'Keynote', description: '~45 min · main stage' },
  { value: 'workshop', label: 'Workshop', description: '~90 min · hands-on' },
  { value: 'panel', label: 'Panel', description: 'Moderated discussion' },
]

const STEPS = [
  { id: 1, label: 'About you' },
  { id: 2, label: 'Your talk' },
  { id: 3, label: 'Review' },
]

export default function ApplyToSpeak({ variant = 'apply' }) {
  const { isAuthenticated, loading: authLoading, user } = useAuth()
  const [eligibilityLoading, setEligibilityLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [tracks, setTracks] = useState(DEFAULT_TRACKS)
  const [formats, setFormats] = useState(DEFAULT_FORMATS)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()
  const [agreed, setAgreed] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [formData, setFormData] = useState({
    fullName: '',
    roleKey: '',
    roleCustom: '',
    occupation: '',
    role: '',
    organization: '',
    email: '',
    bio: '',
    profilePhoto: null,
    profilePhotoPreview: '',
    cv: null,
    cvName: '',
    sessionTitle: '',
    track: '',
    format: '',
    abstract: '',
    keyTakeaways: '',
    linkedin: '',
    twitter: '',
    techRequirements: '',
    coSpeakers: '',
  })

  useEffect(() => {
    outreachApi
      .options()
      .then((res) => {
        if (res.data?.speaker_tracks?.length) setTracks(res.data.speaker_tracks)
        if (res.data?.speaker_formats?.length) {
          setFormats(
            res.data.speaker_formats.map((f) => ({
              ...f,
              description: DEFAULT_FORMATS.find((d) => d.value === f.value)?.description,
            })),
          )
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!user) return
    setFormData((prev) => ({
      ...prev,
      fullName: prev.fullName || user.full_name || '',
      email: user.email || prev.email,
    }))
  }, [user])

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      setEligibilityLoading(false)
      return
    }
    outreachApi
      .speakerApplicationMe()
      .then((res) => {
        if (res.meta?.has_application) {
          setIsSubmitted(true)
        }
      })
      .catch(() => {})
      .finally(() => setEligibilityLoading(false))
  }, [authLoading, isAuthenticated])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const setField = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const goNext = () => {
    const errs = step === 1 ? validateSpeakerStep1(formData) : validateSpeakerStep2(formData)
    if (Object.keys(errs).length) {
      setFieldErrors(errs)
      return
    }
    setFieldErrors({})
    setStep((s) => s + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async () => {
    if (!agreed) {
      setError('Please confirm the code of conduct and privacy policy.')
      return
    }
    const errs = { ...validateSpeakerStep1(formData), ...validateSpeakerStep2(formData) }
    if (Object.keys(errs).length) {
      setFieldErrors(errs)
      setError('Please fix the highlighted fields.')
      return
    }
    if (!formData.profilePhoto || !formData.cv) {
      const missing = {
        ...(!formData.profilePhoto && { profilePhoto: 'Upload a professional headshot on step 1.' }),
        ...(!formData.cv && { cv: 'Upload your CV on step 1.' }),
      }
      setFieldErrors((prev) => ({ ...prev, ...missing }))
      setError('Your photo and CV are required. Go back to step 1 to upload them.')
      setStep(1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const body = new FormData()
      body.append('full_name', formData.fullName.trim())
      body.append('email', formData.email.trim())
      body.append('occupation', formData.occupation.trim())
      body.append('role', formData.role.trim())
      body.append('professional_title', roleToProfessionalTitle(formData.roleKey, formData.roleCustom))
      body.append('organization', formData.organization.trim())
      body.append('bio', formData.bio.trim())
      body.append('profile_photo', formData.profilePhoto)
      body.append('cv', formData.cv)
      body.append('linkedin_url', formData.linkedin.trim())
      body.append('twitter_handle', formData.twitter.trim())
      body.append('session_title', formData.sessionTitle.trim())
      body.append('track', formData.track)
      body.append('session_format', formData.format)
      body.append('abstract', formData.abstract.trim())
      body.append('key_takeaways', formData.keyTakeaways.trim())
      body.append('tech_requirements', formData.techRequirements.trim())
      body.append('co_speakers', formData.coSpeakers.trim())
      if (honeypot) body.append('website', honeypot)
      await outreachApi.submitSpeakerApplication(body, { turnstileToken: getToken() })
      setIsSubmitted(true)
      window.scrollTo(0, 0)
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        const mapped = mapSpeakerApiErrors(err.details)
        setFieldErrors((prev) => ({ ...prev, ...mapped }))
        setError(firstSpeakerApiErrorMessage(err.details, err.message))
        setStep(speakerErrorStep(mapped))
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to submit application. Please try again.')
      }
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  if (authLoading || eligibilityLoading) {
    return (
      <main className="pt-32 pb-20 text-center">
        <p className="body-lg text-on-surface-variant">Loading…</p>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <SpeakerApplyGate onboarding={variant === 'onboarding'} />
  }

  if (isSubmitted) {
    return (
      <main className="pt-24 md:pt-32 pb-20 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto text-center">
        <span className="material-symbols-outlined text-primary-ink text-6xl mb-6">check_circle</span>
        <h1 className="headline-lg text-primary mb-4 uppercase">Application received</h1>
        <p className="body-lg text-on-surface-variant max-w-xl mx-auto mb-8">
          Thank you for {variant === 'onboarding' ? 'completing your speaker profile' : 'applying to speak'} at Ummah
          Tech Fest Ghana 2027. We sent a confirmation to your email and will notify you when the program committee has
          reviewed your submission.
        </p>
        <Link to="/" className="btn-primary inline-block">Back to home</Link>
      </main>
    )
  }

  const trackLabel = tracks.find((t) => t.value === formData.track)?.label || formData.track
  const formatLabel = formats.find((f) => f.value === formData.format)?.label || formData.format
  const roleLabel = roleToProfessionalTitle(formData.roleKey, formData.roleCustom)
  const progressWidth = step === 1 ? '0%' : `${((step - 1) / (STEPS.length - 1)) * 100}%`

  return (
    <main className="pt-24 md:pt-32 pb-20">
      <section className="max-w-3xl mx-auto px-margin-mobile md:px-margin-desktop mb-10">
        <p className="label-md text-secondary-ink uppercase tracking-widest mb-2">
          {variant === 'onboarding' ? 'Speaker onboarding' : 'Call for speakers'}
        </p>
        <h1 className="headline-lg text-primary mb-3 uppercase">
          {variant === 'onboarding' ? (
            <>Complete your <span className="text-primary-ink">profile</span></>
          ) : (
            <>Speaker <span className="text-primary-ink">application</span></>
          )}
        </h1>
        <p className="body-md text-on-surface-variant max-w-xl">
          {variant === 'onboarding'
            ? 'You accepted our invitation — add your session details, bio, and materials below.'
            : 'Three short steps — about you, your talk, then review and submit.'}
        </p>
      </section>

      <section className="max-w-3xl mx-auto px-margin-mobile md:px-margin-desktop">
        <nav className="relative mb-8" aria-label="Application progress">
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-outline-variant/30" />
          <div
            className="absolute top-5 left-0 h-0.5 bg-primary-fixed transition-all duration-500"
            style={{ width: progressWidth }}
          />
          <ol className="flex justify-between gap-2">
            {STEPS.map((s) => (
              <li key={s.id} className="flex flex-col items-center flex-1 min-w-0">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                    step > s.id
                      ? 'bg-primary-fixed text-on-primary-fixed'
                      : step === s.id
                        ? 'bg-primary-fixed text-on-primary-fixed ring-4 ring-primary-ink/20'
                        : 'bg-surface-container-high text-on-surface-variant border border-outline-variant/40'
                  }`}
                >
                  {step > s.id ? (
                    <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check
                    </span>
                  ) : (
                    s.id
                  )}
                </div>
                <span className="text-xs mt-2 text-center text-on-surface-variant font-medium truncate w-full">
                  {s.label}
                </span>
              </li>
            ))}
          </ol>
        </nav>

        <div className="glass-panel p-6 md:p-10 rounded-sm border border-outline-variant/30">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/30 body-md" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={(e) => e.preventDefault()} className="space-y-8 relative">
            <HoneypotField value={honeypot} onChange={setHoneypot} />

            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="headline-sm text-primary mb-1">About you</h2>
                  <p className="text-sm text-on-surface-variant">Tell us who you are and how to reach you.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <FormField label="Full name" htmlFor="fullName" required error={fieldErrors.fullName}>
                    <FormInput
                      id="fullName"
                      name="fullName"
                      autoComplete="name"
                      value={formData.fullName}
                      onChange={handleChange}
                      hasError={!!fieldErrors.fullName}
                    />
                  </FormField>
                  <FormField label="Work email" htmlFor="email" required error={fieldErrors.email}>
                    <FormInput
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      readOnly={!!user?.email}
                      hasError={!!fieldErrors.email}
                    />
                  </FormField>
                  <RoleSelect
                    roleKey={formData.roleKey}
                    customRole={formData.roleCustom}
                    onRoleChange={(v) => setField('roleKey', v)}
                    onCustomChange={(v) => setField('roleCustom', v)}
                    error={fieldErrors.roleKey}
                  />
                  <FormField label="Organization" htmlFor="organization" required error={fieldErrors.organization}>
                    <FormInput
                      id="organization"
                      name="organization"
                      autoComplete="organization"
                      placeholder="Company, university, or community"
                      value={formData.organization}
                      onChange={handleChange}
                      hasError={!!fieldErrors.organization}
                    />
                  </FormField>
                  <FormField label="Occupation" htmlFor="occupation" required error={fieldErrors.occupation}>
                    <FormInput
                      id="occupation"
                      name="occupation"
                      placeholder="e.g. Software Engineer, Researcher"
                      value={formData.occupation}
                      onChange={handleChange}
                      hasError={!!fieldErrors.occupation}
                    />
                  </FormField>
                  <FormField label="Primary Role" htmlFor="role" required error={fieldErrors.role}>
                    <FormInput
                      id="role"
                      name="role"
                      placeholder="e.g. Lead Speaker, Panelist"
                      value={formData.role}
                      onChange={handleChange}
                      hasError={!!fieldErrors.role}
                    />
                  </FormField>
                  <div className="md:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        label="Profile photo"
                        htmlFor="profilePhoto"
                        hint="Professional headshot · JPEG/PNG · max 5MB"
                        required
                        error={fieldErrors.profilePhoto}
                      >
                        <div className="flex flex-wrap items-start gap-4">
                          {formData.profilePhotoPreview && (
                            <img
                              src={formData.profilePhotoPreview}
                              alt=""
                              className="w-12 h-12 rounded-lg object-cover border border-outline-variant/30"
                            />
                          )}
                          <input
                            id="profilePhoto"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="block w-full text-xs text-on-surface-variant file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary-fixed/15 file:text-primary-ink file:font-bold file:uppercase file:text-[10px]"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              if (file.size > 5 * 1024 * 1024) {
                                setFieldErrors((prev) => ({ ...prev, profilePhoto: 'Photo must be 5MB or smaller.' }))
                                return
                              }
                              setFieldErrors((prev) => ({ ...prev, profilePhoto: '' }))
                              setFormData((prev) => ({
                                ...prev,
                                profilePhoto: file,
                                profilePhotoPreview: URL.createObjectURL(file),
                              }))
                            }}
                          />
                        </div>
                      </FormField>

                      <FormField
                        label="CV / Resume"
                        htmlFor="cv"
                        hint="PDF or Word · max 10MB"
                        required
                        error={fieldErrors.cv}
                      >
                        <div className="flex flex-col gap-2">
                          <input
                            id="cv"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            className="block w-full text-xs text-on-surface-variant file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary-fixed/15 file:text-primary-ink file:font-bold file:uppercase file:text-[10px]"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              if (file.size > 10 * 1024 * 1024) {
                                setFieldErrors((prev) => ({ ...prev, cv: 'CV must be 10MB or smaller.' }))
                                return
                              }
                              setFieldErrors((prev) => ({ ...prev, cv: '' }))
                              setFormData((prev) => ({
                                ...prev,
                                cv: file,
                                cvName: file.name,
                              }))
                            }}
                          />
                          {formData.cvName && (
                            <span className="text-[10px] text-secondary-ink font-medium truncate italic">
                              Selected: {formData.cvName}
                            </span>
                          )}
                        </div>
                      </FormField>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <FormField
                      label="Speaker bio"
                      htmlFor="bio"
                      hint="A short intro for the program committee (40+ characters)."
                      required
                      error={fieldErrors.bio}
                    >
                      <FormTextarea
                        id="bio"
                        name="bio"
                        rows={4}
                        value={formData.bio}
                        onChange={handleChange}
                        hasError={!!fieldErrors.bio}
                      />
                    </FormField>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="headline-sm text-primary mb-1">Your talk</h2>
                  <p className="text-sm text-on-surface-variant">What you want to present at the festival.</p>
                </div>
                <FormField
                  label="Proposed talk title"
                  htmlFor="sessionTitle"
                  hint="The headline attendees will see in the schedule."
                  required
                  error={fieldErrors.sessionTitle}
                >
                  <FormInput
                    id="sessionTitle"
                    name="sessionTitle"
                    value={formData.sessionTitle}
                    onChange={handleChange}
                    hasError={!!fieldErrors.sessionTitle}
                  />
                </FormField>
                <FormField label="Conference track" required error={fieldErrors.track}>
                  <ChoiceCards
                    name="Conference track"
                    value={formData.track}
                    onChange={(v) => setField('track', v)}
                    options={tracks}
                    columns={2}
                  />
                </FormField>
                <FormField label="Session format" required error={fieldErrors.format}>
                  <ChoiceCards
                    name="Session format"
                    value={formData.format}
                    onChange={(v) => setField('format', v)}
                    options={formats}
                    columns={3}
                  />
                </FormField>
                <FormField
                  label="Abstract"
                  htmlFor="abstract"
                  hint="Summarize your talk for reviewers (80+ characters)."
                  required
                  error={fieldErrors.abstract}
                >
                  <FormTextarea
                    id="abstract"
                    name="abstract"
                    rows={5}
                    value={formData.abstract}
                    onChange={handleChange}
                    hasError={!!fieldErrors.abstract}
                  />
                </FormField>
                <FormField
                  label="Key takeaways"
                  htmlFor="keyTakeaways"
                  hint="What should attendees leave knowing? One point per line works well."
                  required
                  error={fieldErrors.keyTakeaways}
                >
                  <FormTextarea
                    id="keyTakeaways"
                    name="keyTakeaways"
                    rows={4}
                    value={formData.keyTakeaways}
                    onChange={handleChange}
                    hasError={!!fieldErrors.keyTakeaways}
                  />
                </FormField>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="headline-sm text-primary mb-1">Review & submit</h2>
                  <p className="text-sm text-on-surface-variant">Confirm your details before sending.</p>
                </div>
                <dl className="rounded-xl border border-outline-variant/30 divide-y divide-outline-variant/20 text-sm">
                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:gap-4">
                    <dt className="text-on-surface-variant shrink-0 sm:w-28">Speaker</dt>
                    <dd className="text-on-surface font-medium">
                      {formData.fullName} · {roleLabel} at {formData.organization}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:gap-4">
                    <dt className="text-on-surface-variant shrink-0 sm:w-28">Talk</dt>
                    <dd className="text-on-surface">{formData.sessionTitle}</dd>
                  </div>
                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:gap-4">
                    <dt className="text-on-surface-variant shrink-0 sm:w-28">Program</dt>
                    <dd className="text-on-surface">
                      {trackLabel} · {formatLabel}
                    </dd>
                  </div>
                </dl>
                <details className="rounded-xl border border-outline-variant/30 overflow-hidden">
                  <summary className="px-4 py-3 text-sm font-medium text-secondary-ink cursor-pointer hover:bg-surface-container-high/50">
                    Optional — links & logistics
                  </summary>
                  <div className="p-4 pt-0 grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-outline-variant/20">
                    <FormField label="LinkedIn" htmlFor="linkedin" error={fieldErrors.linkedin}>
                      <FormInput
                        id="linkedin"
                        name="linkedin"
                        value={formData.linkedin}
                        onChange={handleChange}
                        placeholder="https://linkedin.com/in/…"
                        hasError={!!fieldErrors.linkedin}
                      />
                    </FormField>
                    <FormField label="X (Twitter)" htmlFor="twitter" error={fieldErrors.twitter}>
                      <FormInput
                        id="twitter"
                        name="twitter"
                        value={formData.twitter}
                        onChange={handleChange}
                        placeholder="@handle"
                        hasError={!!fieldErrors.twitter}
                      />
                    </FormField>
                    <div className="md:col-span-2">
                      <FormField label="Tech requirements" htmlFor="techRequirements" hint="AV, adapters, or room setup needs.">
                        <FormTextarea id="techRequirements" name="techRequirements" rows={2} value={formData.techRequirements} onChange={handleChange} />
                      </FormField>
                    </div>
                    <div className="md:col-span-2">
                      <FormField label="Co-speakers" htmlFor="coSpeakers">
                        <FormInput id="coSpeakers" name="coSpeakers" value={formData.coSpeakers} onChange={handleChange} />
                      </FormField>
                    </div>
                  </div>
                </details>
                <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-outline-variant/30 p-4 hover:border-outline-variant/50 transition-colors">
                  <input
                    type="checkbox"
                    className="mt-0.5 w-4 h-4 rounded border-outline-variant accent-primary-ink"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span className="text-sm text-on-surface-variant leading-relaxed">
                    I confirm this information is accurate and agree to the Code of Conduct and Privacy Policy.
                  </span>
                </label>
              </div>
            )}

            {step === 3 && turnstile}

            <div className="flex justify-between gap-4 pt-2 border-t border-outline-variant/20">
              <button
                type="button"
                className={`btn-secondary text-sm py-3 px-6 ${step === 1 ? 'invisible' : ''}`}
                onClick={() => {
                  setStep((s) => s - 1)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              >
                Back
              </button>
              {step < 3 ? (
                <button type="button" className="btn-primary text-sm py-3 px-8" onClick={goNext}>
                  Continue
                </button>
              ) : (
                <button type="button" className="btn-primary text-sm py-3 px-8 disabled:opacity-60" disabled={submitting} onClick={handleSubmit}>
                  {submitting ? 'Submitting…' : 'Submit application'}
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}
