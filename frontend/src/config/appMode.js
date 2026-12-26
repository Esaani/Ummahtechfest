/**
 * Which half of the platform this build serves.
 *   public: the marketing/registration site (no accounts, no login, no admin)
 *   staff:  staff.ummahtechfest.com only (login, admin portal, invites, password reset)
 *   all:    everything in one app (local development default, and the legacy single-site deploy)
 * Set VITE_APP_MODE at build time. VITE_STAFF_URL is where public builds send old staff links.
 */
const raw = (import.meta.env.VITE_APP_MODE || 'all').toLowerCase()

export const APP_MODE = ['public', 'staff', 'all'].includes(raw) ? raw : 'all'
export const isPublicMode = APP_MODE === 'public'
export const isStaffMode = APP_MODE === 'staff'
/** Public site address, used by the staff build's "View site" link. */
export const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL || '').replace(/\/$/, '')
export const STAFF_URL = (import.meta.env.VITE_STAFF_URL || '').replace(/\/$/, '')
