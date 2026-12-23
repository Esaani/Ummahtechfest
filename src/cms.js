// Connection to the CMS (admin) data.
// Set VITE_CMS_API_URL to the CMS API base, e.g. https://api.ummahtechfest.com
//   GET  {base}/speakers  -> [ { id, name, role, group, status, photo, social: { linkedin, x, instagram, facebook } } ]
//   PUT  {base}/speakers  <- the same list (needs the admin login token as a Bearer header)
// Without it, the site uses src/data/speakers.js.
import defaultSpeakers from './data/speakers.js'

export const cmsUrl = (import.meta.env.VITE_CMS_API_URL || '').replace(/\/$/, '')

export async function getSpeakers() {
  if (!cmsUrl) return defaultSpeakers
  try {
    const res = await fetch(`${cmsUrl}/speakers`)
    if (!res.ok) throw new Error(String(res.status))
    const list = await res.json()
    return Array.isArray(list) ? list : defaultSpeakers
  } catch (e) {
    return defaultSpeakers
  }
}

export async function saveSpeakers(list, token) {
  if (!cmsUrl) return { saved: false, reason: 'not-connected' }
  const res = await fetch(`${cmsUrl}/speakers`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(list) })
  if (!res.ok) throw new Error('Could not save speakers to the CMS.')
  return { saved: true }
}
