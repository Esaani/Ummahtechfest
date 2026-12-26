import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ApiError, volunteerApi } from '../api/client'
import PageHeroBand from '../components/PageHeroBand'

const STATUS_LABELS = {
  submitted: 'Submitted — awaiting review',
  under_review: 'Under review by our team',
  interview: 'Interview scheduled',
  accepted: 'Accepted',
  rejected: 'Not selected',
  withdrawn: 'Withdrawn',
}

/**
 * Applicants have no account: the private link in their confirmation email
 * (/volunteer/status?token=…) is how they see or withdraw their application.
 */
export default function VolunteerStatus() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const location = useLocation()
  const submittedEmail = location.state?.submittedEmail
  const [app, setApp] = useState(null)
  const [canWithdraw, setCanWithdraw] = useState(false)
  const [loading, setLoading] = useState(!!token)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  useEffect(() => {
    if (!token) return
    volunteerApi
      .applicationStatus(token)
      .then((res) => {
        setApp(res.data)
        setCanWithdraw(!!res.meta?.can_withdraw)
      })
      .catch((err) => {
        if (err instanceof ApiError && err.code === 'NOT_FOUND') setNotFound(true)
        else setError('Unable to load your application. Please try again.')
      })
      .finally(() => setLoading(false))
  }, [token])

  const handleWithdraw = async () => {
    setWithdrawing(true)
    setError('')
    try {
      const res = await volunteerApi.withdraw(token)
      setApp(res.data)
      setCanWithdraw(false)
      setConfirming(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not withdraw application.')
    } finally {
      setWithdrawing(false)
    }
  }

  if (loading) {
    return (
      <main className="pt-32 pb-20 text-center">
        <p className="text-on-surface-variant">Loading...</p>
      </main>
    )
  }

  if (!token || notFound || !app) {
    const justApplied = !token && submittedEmail
    return (
      <>
        <PageHeroBand
          eyebrow="Volunteer"
          title={justApplied ? <>Application <span className="text-primary-fixed">received</span></> : <>Application <span className="text-primary-fixed">status</span></>}
          subtitle={
            justApplied
              ? `Thank you. We sent a confirmation to ${submittedEmail} with a private link to check your status.`
              : notFound
                ? 'We could not find that application. Please use the link from your confirmation email.'
                : 'Use the private link in your confirmation email to see your application status.'
          }
        >
          {error && <p className="mt-4 text-error" role="alert">{error}</p>}
          {!justApplied && (
            <Link to="/volunteer/apply" className="btn-primary inline-flex mt-8 px-8 py-3">
              Apply to volunteer
            </Link>
          )}
        </PageHeroBand>
        <div className="pb-20" />
      </>
    )
  }

  return (
    <>
      <PageHeroBand eyebrow="Volunteer" title={<>Application <span className="text-primary-fixed">status</span></>} />
      <main className="pt-10 pb-20 px-margin-mobile md:px-margin-desktop max-w-2xl mx-auto">
        {error && <p className="mb-4 text-error" role="alert">{error}</p>}

        <div className="card-cut bg-white border border-outline-variant/40 p-8 space-y-4">
          <p className="headline-sm text-primary-ink">{STATUS_LABELS[app.status] || app.status}</p>
          <p className="body-md text-on-surface-variant">Submitted {new Date(app.created_at).toLocaleDateString()}</p>
          {app.preferred_roles?.length > 0 && (
            <p className="body-md">Pathways: {app.preferred_roles.map((p) => p.name).join(', ')}</p>
          )}

          {app.status === 'accepted' && (
            <p className="body-md text-on-surface-variant text-sm">
              Congratulations. Our team will email you the next steps and your assignment.
            </p>
          )}

          {app.status === 'submitted' && (
            <p className="body-md text-on-surface-variant text-sm">
              You may withdraw while your application is awaiting review. Once our team begins review, withdrawal is no longer available.
            </p>
          )}

          {app.status === 'withdrawn' && (
            <p className="body-md text-on-surface-variant text-sm">
              This application was withdrawn. Each email address may apply only once, so a new application cannot be submitted.
            </p>
          )}

          {canWithdraw && !confirming && (
            <button type="button" onClick={() => setConfirming(true)} className="mt-4 px-6 py-2 border border-outline-variant/50 label-md">
              Withdraw application
            </button>
          )}
          {canWithdraw && confirming && (
            <div className="mt-4 p-4 bg-error/5 border border-error/30" role="alertdialog" aria-label="Confirm withdrawal">
              <p className="body-md mb-3">Withdraw your application? You will not be able to apply again with this email.</p>
              <div className="flex gap-3">
                <button type="button" onClick={handleWithdraw} disabled={withdrawing} className="px-6 py-2 bg-error text-white label-md disabled:opacity-50">
                  {withdrawing ? 'Withdrawing...' : 'Yes, withdraw'}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="px-6 py-2 border border-outline-variant/50 label-md">
                  Keep it
                </button>
              </div>
            </div>
          )}
        </div>

        <Link to="/volunteer" className="inline-block mt-8 text-primary-ink label-md">
          ← Back to program
        </Link>
      </main>
    </>
  )
}
