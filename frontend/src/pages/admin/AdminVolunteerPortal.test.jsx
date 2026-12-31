import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminVolunteerPortal from './AdminVolunteerPortal'

const email = vi.fn()
const update = vi.fn()
const NOTE = { id: 'a1', title: 'Briefing', body: 'Meet at 8.', is_published: true, role_id: 'r1', target_role_name: 'Ushers', created_at: '2026-12-01T10:00:00Z' }

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    volunteerApi: {
      adminRoles: () => Promise.resolve({ data: [{ id: 'r1', name: 'Ushers' }] }),
      adminAnnouncements: () => Promise.resolve({ data: [NOTE] }),
      emailAdminAnnouncement: (...a) => email(...a),
      updateAdminAnnouncement: (...a) => update(...a),
    },
  }
})

describe('Volunteer announcements', () => {
  beforeEach(() => {
    email.mockReset()
    update.mockReset()
  })

  it('previews first and sends only after approval', async () => {
    email.mockResolvedValueOnce({ data: { eligible: 3, audience: 3, will_send: 3, hourly_limit: 100, sent: 0 } })
    email.mockResolvedValueOnce({ data: { sent: 3 } })
    const user = userEvent.setup()
    render(<AdminVolunteerPortal />)
    await user.click(await screen.findByRole('button', { name: 'Email volunteers' }))
    expect(email).toHaveBeenLastCalledWith('a1', { dry_run: true })
    expect(await screen.findByText('Email 3 volunteers?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send emails' }))
    expect(email).toHaveBeenLastCalledWith('a1', { dry_run: false })
    expect(await screen.findByText(/3 emails are on the way/)).toBeInTheDocument()
  })

  it('keeps the audience when an announcement is edited', async () => {
    update.mockResolvedValue({ data: NOTE })
    const user = userEvent.setup()
    render(<AdminVolunteerPortal />)
    await user.click(await screen.findByRole('button', { name: 'Edit announcement' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(update).toHaveBeenCalledWith('a1', expect.objectContaining({ target_role_id: 'r1' }))
  })
})
