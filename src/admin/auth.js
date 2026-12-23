// Admin login for Ummah Tech Fest.
//
// The site has no server of its own yet, so this file talks to a login service that the
// developer provides. Set VITE_ADMIN_AUTH_URL (in .env or the hosting settings) to an
// endpoint that accepts POST { email, password } and returns JSON:
//   { "token": "...", "user": { "name": "Saani Eliasu", "email": "...", "role": "Super admin" } }
// Passwords are checked on that server, never in this code.
// Until it is set, the admin stays locked on the live site. In local development
// (npm run dev) a "preview mode" button lets the developer look around.

const KEY = 'utf_admin_session'
const MAX_AGE_MS = 8 * 60 * 60 * 1000 // sign out after 8 hours

export const authUrl = import.meta.env.VITE_ADMIN_AUTH_URL || ''
export const previewAllowed = import.meta.env.DEV === true

// Which admin sections each role can open (keys match the admin menu).
export const ROLE_VIEWS = {
  'Super admin': ['dashboard', 'event', 'homepage', 'speakers', 'schedule', 'tickets', 'gallery', 'sponsors', 'volunteers', 'finance', 'staff', 'pages'],
  'Event lead': ['dashboard', 'event', 'homepage', 'speakers', 'schedule', 'tickets', 'gallery', 'volunteers'],
  'Content editor': ['dashboard', 'homepage', 'speakers', 'schedule', 'tickets', 'gallery', 'pages'],
  'Finance officer': ['dashboard', 'finance', 'sponsors'],
  'Volunteer coordinator': ['dashboard', 'volunteers'],
}
export const viewsFor = (role) => ROLE_VIEWS[role] || ['dashboard']

export function getSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    if (!s || !s.user || Date.now() - s.at > MAX_AGE_MS) { sessionStorage.removeItem(KEY); return null }
    return s
  } catch (e) { return null }
}

function save(session) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...session, at: Date.now() })) } catch (e) { /* storage off */ }
  return session
}

export async function signIn(email, password) {
  if (!authUrl) throw new Error('Login is not connected yet. Ask the developer to set VITE_ADMIN_AUTH_URL.')
  let res
  try {
    res = await fetch(authUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  } catch (e) { throw new Error('Could not reach the login service. Check your connection and try again.') }
  if (res.status === 401 || res.status === 403) throw new Error('Wrong email or password.')
  if (!res.ok) throw new Error('Login failed. Please try again in a moment.')
  const data = await res.json()
  if (!data || !data.user) throw new Error('Login failed. Please try again in a moment.')
  return save({ token: data.token || '', user: data.user })
}

export function previewSignIn() {
  return save({ token: '', user: { name: 'Preview user', email: '', role: 'Super admin', preview: true } })
}

export function signOut() {
  try { sessionStorage.removeItem(KEY) } catch (e) { /* ignore */ }
}
