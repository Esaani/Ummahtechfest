import { useState } from 'react'
import logo from '../assets/logo.png'
import { signIn, previewSignIn, authUrl, previewAllowed } from './auth.js'

const D = '#0F3B2E', G = '#A8E00A', TX = '#3a4a44'
const cut = (n) => `polygon(0 0, 100% 0, 100% calc(100% - ${n}px), calc(100% - ${n}px) 100%, 0 100%)`
const inp = { padding: '14px 16px', border: '1px solid rgba(15,59,46,0.25)', background: '#FFFFFF', color: D, fontSize: 15, fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' }

export default function AdminLogin({ onSignedIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Enter your email and password.'); return }
    setBusy(true)
    try { onSignedIn(await signIn(email.trim(), password)) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="rd rd-admin" style={{ minHeight: '100vh', background: D, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'Inter, system-ui, sans-serif', color: D }}>
      <form onSubmit={submit} noValidate style={{ width: '100%', maxWidth: 420, background: '#FFFFFF', clipPath: cut(28), padding: '40px 36px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <img src={logo} alt="Ummah Tech Fest" style={{ height: 52, width: 'auto', alignSelf: 'flex-start' }} />
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Space Grotesk', sans-serif", fontSize: 30, letterSpacing: '-0.5px' }}>Admin sign in</h1>
          <p style={{ margin: '6px 0 0', color: TX, fontSize: 14 }}>For Ummah Tech Fest staff only.</p>
        </div>
        {!authUrl && (
          <p role="note" style={{ margin: 0, background: '#FFF8D6', color: '#5a4b00', padding: '10px 12px', fontSize: 13, fontWeight: 600 }}>Login is not connected yet, so the admin is locked. The developer needs to set VITE_ADMIN_AUTH_URL.</p>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="admin-email" style={{ fontWeight: 600, fontSize: 14 }}>Email</label>
          <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} style={inp} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="admin-password" style={{ fontWeight: 600, fontSize: 14 }}>Password</label>
          <div style={{ display: 'flex' }}>
            <input id="admin-password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ ...inp, flex: 1 }} />
            <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'} style={{ border: '1px solid rgba(15,59,46,0.25)', borderLeft: 0, background: '#F2F3EC', color: D, padding: '0 14px', fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', minWidth: 64 }}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        {error && <p role="alert" style={{ margin: 0, color: '#B3261E', fontSize: 14, fontWeight: 600 }}>{error}</p>}
        <button type="submit" className="abtn" disabled={busy} style={{ background: G, color: D, border: 0, fontWeight: 700, fontSize: 15, padding: 16, clipPath: cut(12), cursor: busy ? 'wait' : 'pointer', fontFamily: 'inherit', letterSpacing: '.5px' }}>{busy ? 'SIGNING IN…' : 'SIGN IN'}</button>
        <p style={{ margin: 0, fontSize: 13, color: TX }}>Forgot your password? Email <a href="mailto:marketing@ummahtechfest.com" style={{ color: '#4F7A00', fontWeight: 600 }}>marketing@ummahtechfest.com</a>.</p>
        {previewAllowed && (
          <button type="button" onClick={() => onSignedIn(previewSignIn())} style={{ background: 'none', border: '1.5px dashed rgba(15,59,46,0.4)', color: D, padding: 12, fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Continue in preview mode (local development only)</button>
        )}
      </form>
    </div>
  )
}
