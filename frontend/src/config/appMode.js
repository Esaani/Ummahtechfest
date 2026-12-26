const raw = (import.meta.env.VITE_APP_MODE || 'all').toLowerCase()

export const APP_MODE = ['public', 'staff', 'all'].includes(raw) ? raw : 'all'
export const isPublicMode = APP_MODE === 'public'
export const isStaffMode = APP_MODE === 'staff'
export const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL || '').replace(/\/$/, '')
export const STAFF_URL = (import.meta.env.VITE_STAFF_URL || '').replace(/\/$/, '')
