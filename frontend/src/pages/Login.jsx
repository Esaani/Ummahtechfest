import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { ApiError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import AuthPageShell from '../components/AuthPageShell'
import HoneypotField from '../components/HoneypotField'
import { useTurnstile } from '../components/useTurnstile'

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password, honeypot, { turnstileToken: getToken() })
      const to = location.state?.from || '/'
      navigate(to)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details?.non_field_errors?.[0]) {
          setError(err.details.non_field_errors[0])
        } else if (err.details && typeof err.details === 'object' && Object.keys(err.details).length > 0) {
          const firstField = Object.keys(err.details)[0]
          setError(err.details[firstField][0])
        } else {
          setError(err.message)
        }
      } else {
        setError('Unable to sign in. Please try again.')
      }
    } finally {
      resetTurnstile()
      setSubmitting(false)
    }
  }

  const fromVolunteer = location.state?.from?.startsWith('/volunteer')
  return (
    <AuthPageShell
      title={fromVolunteer ? 'Sign in to volunteer' : "Let's get you signed in"}
      subtitle={
        fromVolunteer
          ? 'Use your account to continue your volunteer application.'
          : 'Enter your registration email & password to access your pass.'
      }
      blurb="Where Africa's innovators, investors, and leaders connect. Sign in to access your Ummah Tech Fest Ghana account and join the summit."
      footer={
        <div className="text-center space-y-4">
          <p className="text-sm text-on-surface-variant">
            Don&apos;t have an account yet?
            <Link className="text-primary-ink font-bold hover:underline ml-2" to="/volunteer/apply">Apply to volunteer</Link>
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/70">
            &copy; 2026 Ummah Tech Fest Ghana. All rights reserved.
          </p>
        </div>
      }
    >
        {error && <p className="mb-4 p-3 bg-error/10 text-on-surface body-md" role="alert">{error}</p>}

        <form className="space-y-6 relative" onSubmit={handleSubmit}>
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          {/* Email Field */}
          <div className="group">
            <label className="block label-md text-on-surface-variant mb-2 group-focus-within:text-primary-ink transition-colors uppercase tracking-widest" htmlFor="email">Email Address</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary-ink transition-colors">mail</span>
              <input 
                className="w-full h-14 bg-surface-container-low border border-outline-variant/30 rounded-sm pl-12 pr-6 text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary-ink/50 focus:border-primary-ink transition-all font-body-md" 
                id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" type="email" required
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="group">
            <div className="flex justify-between items-center mb-2">
              <label className="label-md text-on-surface-variant group-focus-within:text-primary-ink transition-colors uppercase tracking-widest" htmlFor="password">Password</label>
              <Link className="label-md text-primary-ink font-bold hover:underline transition-all" to="/forgot-password">Forgot Password?</Link>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary-ink transition-colors">lock</span>
              <input 
                className="w-full h-14 bg-surface-container-low border border-outline-variant/30 rounded-sm pl-12 pr-16 text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary-ink/50 focus:border-primary-ink transition-all font-body-md" 
                id="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" type={showPassword ? "text" : "password"} required
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary-ink transition-colors focus:outline-none flex items-center justify-center w-8 h-8 hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Keep Me Logged In */}
          <div className="flex items-center gap-3 pt-2">
            <div className="relative w-5 h-5">
              <input 
                className="peer w-5 h-5 border-2 border-outline-variant/50 bg-surface-container-low rounded checked:bg-primary-fixed checked:border-primary-ink cursor-pointer appearance-none transition-all hover:border-primary-ink/50" 
                id="keep-logged" 
                type="checkbox"
              />
              <span className="material-symbols-outlined absolute inset-0 text-on-primary-fixed text-[14px] flex items-center justify-center opacity-0 peer-checked:opacity-100 pointer-events-none">check</span>
            </div>
            <label className="label-md text-on-surface-variant cursor-pointer hover:text-on-surface transition-colors" htmlFor="keep-logged">Keep me logged in</label>
          </div>

          {turnstile}

          {/* Sign In Button */}
          <button className="w-full bg-primary-fixed text-on-primary-fixed mt-4 py-4 rounded-sm label-md font-bold btn-cutout-corner hover:bg-primary-fixed-dim transition-colors uppercase tracking-widest disabled:opacity-60" type="submit" disabled={submitting}>
            <span className="relative z-10">Sign In</span>
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          </button>
        </form>
    </AuthPageShell>
  )
}
