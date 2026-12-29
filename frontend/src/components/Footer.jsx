import { Link } from 'react-router-dom'
import { useState } from 'react'
import { outreachApi } from '../api/client.js'
import logo from '../assets/logo.png'
import { PAGES } from '../config/pages'
import SocialIcons from './SocialIcons.jsx'
import { useTurnstile } from './useTurnstile.jsx'
import { isValidEmail } from '../utils/formValidation'

export default function Footer() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const { widget: turnstile, getToken, reset: resetTurnstile } = useTurnstile()

  // Policy links appear once their pages are switched on in config/pages.js
  const policyLinks = [PAGES.codeOfConduct, PAGES.privacy, PAGES.terms].filter((p) => p.live)

  async function handleSubscribe(e) {
    e.preventDefault()
    setError('')
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.')
      return
    }
    setLoading(true)
    try {
      await outreachApi.subscribeNewsletter({ email }, { turnstileToken: getToken() })
      setSuccess(true)
      setEmail('')
    } catch (err) {
      const msg = err?.details?.email?.[0] || err?.message || 'Something went wrong. Please try again.'
      setError(msg)
    } finally {
      resetTurnstile()
      setLoading(false)
    }
  }
  const linkCls = 'text-sm text-white/75 hover:text-primary-fixed transition-colors'
  return (
    <footer className="site-footer bg-forest-deep text-white">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 py-14 md:py-16 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        {/* Brand & socials */}
        <div className="lg:col-span-6">
          <Link to="/" className="inline-block mb-5">
            <img src={logo} alt="Ummah Tech Fest" className="h-12 w-auto object-contain" />
          </Link>
          <p className="text-sm text-white/75 max-w-xs mb-6">
            Nurturing tech talent within the Ummah to benefit all of humanity.
          </p>
          <div className="flex gap-3 mb-4">
            <SocialIcons linkClassName="w-10 h-10 flex items-center justify-center border border-white/25 text-white hover:bg-primary-fixed hover:border-primary-fixed hover:text-on-primary-fixed transition-colors" />
          </div>
          <p className="text-sm text-white/75 mb-1">@ummahtechfest</p>
          <p className="text-sm text-white/75">
            <a className="hover:text-primary-fixed underline underline-offset-2" href="mailto:marketing@ummahtechfest.com">marketing@ummahtechfest.com</a>
            {' · '}
            <a className="hover:text-primary-fixed" href="tel:+233240863405">+233 24 086 3405</a>
          </p>
        </div>

        {/* Newsletter */}
        <div className="lg:col-span-6">
          <h5 className="text-sm font-bold text-white mb-4">Get updates on future Ummah Tech Fest events</h5>
          {success ? (
            <div className="border border-primary-fixed/40 bg-white/5 px-4 py-3 text-sm text-primary-fixed flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">check_circle</span>
              Thanks for subscribing! We&apos;ll keep you updated.
            </div>
          ) : (
            <form className="flex flex-col sm:flex-row gap-3" onSubmit={handleSubscribe}>
              <label htmlFor="footer-newsletter-email" className="sr-only">Your email</label>
              <input
                id="footer-newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError('') }}
                disabled={loading}
                placeholder="Your email"
                className="flex-1 bg-white/10 border border-white/25 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-primary-fixed focus:ring-1 focus:ring-primary-fixed"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim px-6 py-3 text-xs font-bold uppercase tracking-widest transition-colors disabled:opacity-50 disabled:cursor-not-allowed btn-cutout-corner"
              >
                {loading ? 'Subscribing…' : 'Subscribe'}
              </button>
            </form>
          )}
          {!success && turnstile && <div className="mt-3">{turnstile}</div>}
          {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-6 flex flex-col md:flex-row justify-between items-center gap-3 text-center md:text-left">
          <p className="text-xs text-white/65">© 2027 Ummah Tech Fest Ghana. Crafted with Iman and Innovation.</p>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs">
            <li><Link className="text-white/75 hover:text-primary-fixed underline underline-offset-2" to="/sponsor">Sponsor</Link></li>
            <li><Link className="text-white/75 hover:text-primary-fixed underline underline-offset-2" to="/volunteer">Volunteer</Link></li>
            <li><Link className="text-white/75 hover:text-primary-fixed underline underline-offset-2" to="/speaker/apply">Apply to speak</Link></li>
            {policyLinks.map((p) => (
              <li key={p.path}><Link className="text-white/75 hover:text-primary-fixed underline underline-offset-2" to={p.path}>{p.title}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
