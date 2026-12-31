import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminEvents from './AdminEvents'

const adminList = vi.fn()
const adminCreate = vi.fn()
const adminUpdate = vi.fn()

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    eventApi: {
      adminList: () => adminList(),
      adminCreate: (...a) => adminCreate(...a),
      adminUpdate: (...a) => adminUpdate(...a),
    },
  }
})

const EVENT = {
  id: 'e1', name: 'First Fest', slug: 'first-fest', capacity: 100, is_open_for_signup: true,
  confirmed_count: 4, waitlist_count: 9,
}

describe('Events page', () => {
  beforeEach(() => {
    adminList.mockResolvedValue({ data: [EVENT] })
    adminCreate.mockReset()
    adminUpdate.mockReset()
  })

  it('lets staff set the date, venue, time and format of an event', async () => {
    adminUpdate.mockResolvedValue({ data: EVENT })
    const user = userEvent.setup()
    render(<AdminEvents />)
    await user.click(await screen.findByRole('button', { name: 'Edit details' }))
    await user.type(screen.getByLabelText('Venue'), 'Accra AI Community Centre')
    await user.type(screen.getByLabelText(/^Time, as the public/), '1:30 - 4:00 PM GMT')
    await user.click(screen.getByRole('button', { name: 'Save details' }))
    await waitFor(() => expect(adminUpdate).toHaveBeenCalled())
    const [id, body] = adminUpdate.mock.calls[0]
    expect(id).toBe('e1')
    expect(body).toMatchObject({ venue: 'Accra AI Community Centre', time_label: '1:30 - 4:00 PM GMT', starts_on: null, capacity: 100 })
    expect(await screen.findByText(/First Fest was updated/)).toBeInTheDocument()
  })

  it('adds an event and shows its sign-up page', async () => {
    adminCreate.mockResolvedValue({ data: { ...EVENT, id: 'e2', name: 'Second Summit', slug: 'second-summit' } })
    const user = userEvent.setup()
    render(<AdminEvents />)
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await user.type(screen.getByLabelText('Event name'), 'Second Summit')
    await user.click(screen.getByRole('button', { name: 'Save event' }))
    expect(adminCreate).toHaveBeenCalledWith({ name: 'Second Summit' })
    expect(await screen.findByText(/sign-up page is \/tickets\/second-summit/)).toBeInTheDocument()
  })
})
