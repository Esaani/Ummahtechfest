const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1'

let _refreshPromise = null

async function _doRefresh() {
  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) throw new Error('no refresh token')

  const res = await fetch(`${API_BASE}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
  if (!res.ok) throw new Error('refresh failed')

  const body = await res.json()
  localStorage.setItem('access_token', body.access)
  if (body.refresh) localStorage.setItem('refresh_token', body.refresh)
  return body.access
}

function _refreshOnce() {
  if (!_refreshPromise) {
    _refreshPromise = _doRefresh().finally(() => { _refreshPromise = null })
  }
  return _refreshPromise
}

const PAYMENT_ERROR_CODES = new Set([
  'PAYMENT_UNAVAILABLE',
  'PAYMENT_INIT_FAILED',
  'VERIFY_FAILED',
])

const INTERNAL_ERROR_PATTERNS = [
  /not configured/i,
  /paystack/i,
  /webhook secret/i,
  /provider request failed/i,
  /sk_(live|test)_/i,
  /pk_(live|test)_/i,
]

function sanitizeClientErrorMessage(code, message) {
  const text = message || 'Something went wrong. Please try again.'
  if (PAYMENT_ERROR_CODES.has(code)) {
    return 'We could not process your payment right now. Please try again later.'
  }
  if (INTERNAL_ERROR_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'Something went wrong. Please try again later.'
  }
  return text
}

export class ApiError extends Error {
  constructor(code, message, details) {
    super(message)
    this.code = code
    this.details = details
  }
}

async function parseResponse(response) {
  if (response.status === 204) return {}
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const err = body.error || {}
    throw new ApiError(
      err.code || 'UNKNOWN_ERROR',
      sanitizeClientErrorMessage(err.code, err.message),
      err.details,
    )
  }
  return body
}

function _buildFetchArgs(path, options, token) {
  const isFormData = options.body instanceof FormData
  const headers = { ...(options.headers || {}) }
  if (!isFormData && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  return {
    url: `${API_BASE}${path}`,
    init: {
      ...options,
      headers,
      body: options.body ? (isFormData ? options.body : JSON.stringify(options.body)) : undefined,
    },
  }
}

export async function apiRequest(path, options = {}) {
  const { url, init } = _buildFetchArgs(path, options, localStorage.getItem('access_token'))
  const response = await fetch(url, init)

  if (response.status === 401) {
    try {
      const newToken = await _refreshOnce()
      const { url: retryUrl, init: retryInit } = _buildFetchArgs(path, options, newToken)
      return parseResponse(await fetch(retryUrl, retryInit))
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      window.dispatchEvent(new Event('auth:session-expired'))
      return parseResponse(response)
    }
  }

  return parseResponse(response)
}

// Saves a CSV the API sends as a file. Fetched with the sign-in token, so a plain link would not work.
export async function downloadCsv(path) {
  const attempt = (token) => fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  let response = await attempt(localStorage.getItem('access_token'))
  if (response.status === 401) {
    try {
      response = await attempt(await _refreshOnce())
    } catch {
      window.dispatchEvent(new Event('auth:session-expired'))
    }
  }
  if (!response.ok) return parseResponse(response) // throws an ApiError with the server's message
  const name = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') || '')?.[1] || 'export.csv'
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return name
}

// ?status=&q=&page=&page_size= for the staff lists; empty values are left out.
function listQuery({ status, excludeStatus, event, q, page, pageSize } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (excludeStatus) params.set('exclude_status', excludeStatus)
  if (event) params.set('event', event)
  if (q) params.set('q', q)
  if (page) params.set('page', String(page))
  if (pageSize) params.set('page_size', String(pageSize))
  const text = params.toString()
  return text ? `?${text}` : ''
}

const turnstileHeaders = (opts) => (opts?.turnstileToken ? { 'X-Turnstile-Token': opts.turnstileToken } : undefined)

export const authApi = {
  login: (data, opts) => apiRequest('/auth/login/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  me: () => apiRequest('/auth/me/'),
  logout: (refresh) => apiRequest('/auth/logout/', { method: 'POST', body: { refresh } }),
  requestPasswordReset: (data, opts) => apiRequest('/auth/password-reset/request/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  confirmPasswordReset: (data) => apiRequest('/auth/password-reset/confirm/', { method: 'POST', body: data }),
  acceptStaffInvite: (data) => apiRequest('/auth/staff-invite/accept/', { method: 'POST', body: data }),
  adminUsers: (staffOnly) =>
    apiRequest(`/auth/admin/users/${staffOnly ? '?staff=1' : ''}`),
  inviteAdminUser: (data) => apiRequest('/auth/admin/users/invite/', { method: 'POST', body: data }),
  updateAdminUser: (id, data) => apiRequest(`/auth/admin/users/${id}/`, { method: 'PATCH', body: data }),
}

export const registrationsApi = {
  adminPassTypes: () => apiRequest('/registrations/admin/pass-types/'),
  createPassType: (data) => apiRequest('/registrations/admin/pass-types/', { method: 'POST', body: data }),
  updatePassType: (id, data) => apiRequest(`/registrations/admin/pass-types/${id}/`, { method: 'PATCH', body: data }),
  deletePassType: (id) => apiRequest(`/registrations/admin/pass-types/${id}/`, { method: 'DELETE' }),
  adminDashboardStats: (event) =>
    apiRequest(`/registrations/admin/dashboard/stats/${event ? `?event=${encodeURIComponent(event)}` : ''}`),
}

export const eventApi = {
  get: (slug) => apiRequest(`/events/${encodeURIComponent(slug)}/`),
  current: () => apiRequest('/events/current/'),
  adminList: () => apiRequest('/events/admin/events/'),
  adminCreate: (data) => apiRequest('/events/admin/events/', { method: 'POST', body: data }),
  adminUpdate: (id, data) => apiRequest(`/events/admin/events/${id}/`, { method: 'PATCH', body: data }),
}

export const outreachApi = {
  options: () => apiRequest('/outreach/options/'),
  submitSponsorInquiry: (data, opts) => apiRequest('/outreach/sponsor-inquiries/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  speakerApplicationMe: () => apiRequest('/outreach/speaker-applications/me/'),
  submitSpeakerApplication: (data, opts) => apiRequest('/outreach/speaker-applications/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  submitTicketWaitlist: (data, opts) => apiRequest('/outreach/ticket-waitlist/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  adminSponsorInquiries: (params) => apiRequest(`/outreach/admin/sponsor-inquiries/${listQuery(params)}`),
  updateSponsorInquiry: (id, data) =>
    apiRequest(`/outreach/admin/sponsor-inquiries/${id}/`, { method: 'PATCH', body: data }),
  adminSpeakerApplications: (params) => apiRequest(`/outreach/admin/speaker-applications/${listQuery(params)}`),
  getSpeakerApplication: (id) => apiRequest(`/outreach/admin/speaker-applications/${id}/`),
  updateSpeakerApplication: (id, data) =>
    apiRequest(`/outreach/admin/speaker-applications/${id}/`, { method: 'PATCH', body: data }),
  adminTicketWaitlist: (params) => apiRequest(`/outreach/admin/ticket-waitlist/${listQuery(params)}`),
  updateTicketWaitlist: (id, data) =>
    apiRequest(`/outreach/admin/ticket-waitlist/${id}/`, { method: 'PATCH', body: data }),
  importTicketWaitlist: (formData) => apiRequest('/outreach/admin/ticket-waitlist/import/', { method: 'POST', body: formData }),
  inviteTicketWaitlist: (data) => apiRequest('/outreach/admin/ticket-waitlist/invite/', { method: 'POST', body: data }),
  getRsvp: (token) => apiRequest(`/outreach/rsvp/?token=${encodeURIComponent(token)}`),
  sendRsvp: (data) => apiRequest('/outreach/rsvp/', { method: 'POST', body: data }),
  subscribeNewsletter: (data, opts) => apiRequest('/outreach/subscribe/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
}

export const cmsApi = {
  publicSpeakers: () => apiRequest('/cms/speakers/'),
  publicSponsors: (tier) => apiRequest(`/cms/sponsors/${tier ? `?tier=${encodeURIComponent(tier)}` : ''}`),
  adminSpeakers: () => apiRequest('/cms/admin/speakers/'),
  createSpeaker: (data) => apiRequest('/cms/admin/speakers/', { method: 'POST', body: data }),
  updateSpeaker: (id, data) => apiRequest(`/cms/admin/speakers/${id}/`, { method: 'PATCH', body: data }),
  deleteSpeaker: (id) => apiRequest(`/cms/admin/speakers/${id}/`, { method: 'DELETE' }),
  adminSponsors: (tier) => apiRequest(`/cms/admin/sponsors/${tier ? `?tier=${encodeURIComponent(tier)}` : ''}`),
  createSponsor: (data) => apiRequest('/cms/admin/sponsors/', { method: 'POST', body: data }),
  updateSponsor: (id, data) => apiRequest(`/cms/admin/sponsors/${id}/`, { method: 'PATCH', body: data }),
  deleteSponsor: (id) => apiRequest(`/cms/admin/sponsors/${id}/`, { method: 'DELETE' }),
  publicSections: (page) => apiRequest(`/cms/sections/${page ? `?page=${encodeURIComponent(page)}` : ''}`),
  publicSection: (slug) => apiRequest(`/cms/sections/${slug}/`),
  adminSections: (page) => apiRequest(`/cms/admin/sections/${page ? `?page=${encodeURIComponent(page)}` : ''}`),
  getSection: (id) => apiRequest(`/cms/admin/sections/${id}/`),
  createSection: (data) => apiRequest('/cms/admin/sections/', { method: 'POST', body: data }),
  updateSection: (id, data) => apiRequest(`/cms/admin/sections/${id}/`, { method: 'PATCH', body: data }),
  deleteSection: (id) => apiRequest(`/cms/admin/sections/${id}/`, { method: 'DELETE' }),
  adminMedia: (folder) => apiRequest(`/cms/admin/media/${folder ? `?folder=${encodeURIComponent(folder)}` : ''}`),
  uploadMedia: (formData) => apiRequest('/cms/admin/media/', { method: 'POST', body: formData }),
  deleteMedia: (id) => apiRequest(`/cms/admin/media/${id}/`, { method: 'DELETE' }),
  publicSponsorship: () => apiRequest('/cms/sponsorship/'),
  adminSponsorshipPackages: () => apiRequest('/cms/admin/sponsorship/packages/'),
  createSponsorshipPackage: (data) =>
    apiRequest('/cms/admin/sponsorship/packages/', { method: 'POST', body: data }),
  updateSponsorshipPackage: (id, data) =>
    apiRequest(`/cms/admin/sponsorship/packages/${id}/`, { method: 'PATCH', body: data }),
  deleteSponsorshipPackage: (id) =>
    apiRequest(`/cms/admin/sponsorship/packages/${id}/`, { method: 'DELETE' }),
  adminSponsorshipBenefitRows: () => apiRequest('/cms/admin/sponsorship/benefit-rows/'),
  createSponsorshipBenefitRow: (data) =>
    apiRequest('/cms/admin/sponsorship/benefit-rows/', { method: 'POST', body: data }),
  updateSponsorshipBenefitRow: (id, data) =>
    apiRequest(`/cms/admin/sponsorship/benefit-rows/${id}/`, { method: 'PATCH', body: data }),
  deleteSponsorshipBenefitRow: (id) =>
    apiRequest(`/cms/admin/sponsorship/benefit-rows/${id}/`, { method: 'DELETE' }),
  publicSchedule: (homeOnly) =>
    apiRequest(`/cms/schedule/${homeOnly ? '?home=1' : ''}`),
  adminSchedule: (day) =>
    apiRequest(`/cms/admin/schedule/${day ? `?day=${encodeURIComponent(day)}` : ''}`),
  createScheduleSession: (data) => apiRequest('/cms/admin/schedule/', { method: 'POST', body: data }),
  updateScheduleSession: (id, data) => apiRequest(`/cms/admin/schedule/${id}/`, { method: 'PATCH', body: data }),
  deleteScheduleSession: (id) => apiRequest(`/cms/admin/schedule/${id}/`, { method: 'DELETE' }),
  publicVoices: () => apiRequest('/cms/voices/'),
  adminVoices: () => apiRequest('/cms/admin/voices/'),
  createVoice: (data) => apiRequest('/cms/admin/voices/', { method: 'POST', body: data }),
  updateVoice: (id, data) => apiRequest(`/cms/admin/voices/${id}/`, { method: 'PATCH', body: data }),
  deleteVoice: (id) => apiRequest(`/cms/admin/voices/${id}/`, { method: 'DELETE' }),
}

export const paymentsApi = {
  verify: (reference) => apiRequest(`/payments/verify/${encodeURIComponent(reference)}/`),
  donate: (data, opts) => apiRequest('/payments/donations/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  adminDonations: (status) =>
    apiRequest(`/payments/admin/donations/${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  adminWithdrawals: () => apiRequest('/payments/admin/withdrawals/'),
  createWithdrawal: (data) => apiRequest('/payments/admin/withdrawals/', { method: 'POST', body: data }),
  approveWithdrawal: (id, data) => apiRequest(`/payments/admin/withdrawals/${id}/approve/`, { method: 'POST', body: data }),
  
  financeOverview: () => apiRequest('/payments/admin/finance/overview/'),
  
  financeWallets: () => apiRequest('/payments/admin/finance/wallets/'),
  createWallet: (data) => apiRequest('/payments/admin/finance/wallets/', { method: 'POST', body: data }),
  updateWallet: (id, data) => apiRequest(`/payments/admin/finance/wallets/${id}/`, { method: 'PATCH', body: data }),
  deleteWallet: (id) => apiRequest(`/payments/admin/finance/wallets/${id}/`, { method: 'DELETE' }),

  financeBills: () => apiRequest('/payments/admin/finance/bills/'),
  createBill: (data) => apiRequest('/payments/admin/finance/bills/', { method: 'POST', body: data }),
  updateBill: (id, data) => apiRequest(`/payments/admin/finance/bills/${id}/`, { method: 'PATCH', body: data }),
  deleteBill: (id) => apiRequest(`/payments/admin/finance/bills/${id}/`, { method: 'DELETE' }),

  financeExpenses: () => apiRequest('/payments/admin/finance/expenses/'),
  createExpense: (data) => apiRequest('/payments/admin/finance/expenses/', { method: 'POST', body: data }),
  updateExpense: (id, data) => apiRequest(`/payments/admin/finance/expenses/${id}/`, { method: 'PATCH', body: data }),
  deleteExpense: (id) => apiRequest(`/payments/admin/finance/expenses/${id}/`, { method: 'DELETE' }),

  financeGoals: () => apiRequest('/payments/admin/finance/goals/'),
  createGoal: (data) => apiRequest('/payments/admin/finance/goals/', { method: 'POST', body: data }),
  updateGoal: (id, data) => apiRequest(`/payments/admin/finance/goals/${id}/`, { method: 'PATCH', body: data }),
  deleteGoal: (id) => apiRequest(`/payments/admin/finance/goals/${id}/`, { method: 'DELETE' }),
}

export const volunteerApi = {
  listPathways: () => apiRequest('/volunteers/roles/'),
  submitApplication: (data, opts) => apiRequest('/volunteers/applications/', { method: 'POST', body: data, headers: turnstileHeaders(opts) }),
  applicationStatus: (token) => apiRequest(`/volunteers/applications/status/?token=${encodeURIComponent(token)}`),
  withdraw: (token) => apiRequest('/volunteers/applications/status/', { method: 'PATCH', body: { token } }),

  portalSummary: () => apiRequest('/volunteers/portal/'),
  portalTasks: () => apiRequest('/volunteers/portal/tasks/'),
  updatePortalTask: (id, data) => apiRequest(`/volunteers/portal/tasks/${id}/`, { method: 'PATCH', body: data }),
  portalAnnouncements: () => apiRequest('/volunteers/portal/announcements/'),

  adminApplications: (params) => apiRequest(`/volunteers/admin/applications/${listQuery(params)}`),
  getAdminApplication: (id) => apiRequest(`/volunteers/admin/applications/${id}/`),
  updateAdminApplication: (id, data) =>
    apiRequest(`/volunteers/admin/applications/${id}/`, { method: 'PATCH', body: data }),
  adminRoles: () => apiRequest('/volunteers/admin/roles/'),
  adminAcceptedVolunteers: () => apiRequest('/volunteers/admin/volunteers/'),
  adminTasks: (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return apiRequest(`/volunteers/admin/tasks/${q ? `?${q}` : ''}`)
  },
  createAdminTask: (data) => apiRequest('/volunteers/admin/tasks/', { method: 'POST', body: data }),
  updateAdminTask: (id, data) => apiRequest(`/volunteers/admin/tasks/${id}/`, { method: 'PATCH', body: data }),
  deleteAdminTask: (id) => apiRequest(`/volunteers/admin/tasks/${id}/`, { method: 'DELETE' }),
  adminAnnouncements: () => apiRequest('/volunteers/admin/announcements/'),
  emailAdminAnnouncement: (id, data) => apiRequest(`/volunteers/admin/announcements/${id}/email/`, { method: 'POST', body: data }),
  createAdminAnnouncement: (data) => apiRequest('/volunteers/admin/announcements/', { method: 'POST', body: data }),
  updateAdminAnnouncement: (id, data) =>
    apiRequest(`/volunteers/admin/announcements/${id}/`, { method: 'PATCH', body: data }),
  deleteAdminAnnouncement: (id) => apiRequest(`/volunteers/admin/announcements/${id}/`, { method: 'DELETE' }),
}
