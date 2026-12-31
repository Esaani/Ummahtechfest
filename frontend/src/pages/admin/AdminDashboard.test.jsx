import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboard from './AdminDashboard'

const current = vi.fn()

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { first_name: 'Amina' } }) }))
vi.mock('../../api/client', () => ({
  eventApi: { adminList: () => Promise.resolve({ data: [] }), current: () => current() },
  registrationsApi: {
    adminDashboardStats: () => Promise.resolve({ data: { registrations: { total: 9, not_asked: 4, asked: 3, confirmed: 2, declined: 0, trend: [] } } }),
  },
}))

const show = () => render(<MemoryRouter><AdminDashboard /></MemoryRouter>)

describe('Dashboard', () => {
  it('counts down to the date set on the event', async () => {
    const soon = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
    current.mockResolvedValue({ data: { name: 'First Fest', starts_on: soon } })
    show()
    expect(await screen.findByText('10 days to go')).toBeInTheDocument()
    expect(screen.getByText('Not asked yet')).toBeInTheDocument()
    expect(screen.queryByText('Paid')).not.toBeInTheDocument()
  })

  it('says when the event has no date', async () => {
    current.mockResolvedValue({ data: { name: 'First Fest', starts_on: null } })
    show()
    expect(await screen.findByText('No date set yet')).toBeInTheDocument()
  })
})
