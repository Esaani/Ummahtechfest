import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminEvents from './AdminEvents'

const adminList = vi.fn()
const adminCreate = vi.fn()
const adminUpdate = vi.fn()
const site = vi.hoisted(() => ({ url: 'https://public.example', staff: true, permitted: true }))

vi.mock('../../config/appMode', () => ({
  get PUBLIC_URL() {
    return site.url
  },
  get isStaffMode() {
    return site.staff
  },
}))

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ hasAdminPermission: () => site.permitted }) }))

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

const renderPage = () => render(<AdminEvents />, { wrapper: MemoryRouter })

const showEvent = async (overrides) => {
  adminList.mockResolvedValue({ data: [{ ...EVENT, ...overrides }] })
  renderPage()
  return within(await screen.findByRole('listitem', { name: 'First Fest' }))
}

describe('Events page', () => {
  beforeEach(() => {
    adminList.mockResolvedValue({ data: [EVENT] })
    adminCreate.mockReset()
    adminUpdate.mockReset()
    Object.assign(site, { url: 'https://public.example', staff: true, permitted: true })
  })

  it('lets staff set the date, venue, time and format of an event', async () => {
    adminUpdate.mockResolvedValue({ data: EVENT })
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Edit details' }))
    await user.type(screen.getByLabelText('Venue'), 'Accra AI Community Centre')
    fireEvent.change(screen.getByLabelText('Starts at (GMT)'), { target: { value: '13:30' } })
    fireEvent.change(screen.getByLabelText('Ends at (GMT)'), { target: { value: '16:00' } })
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
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await user.type(screen.getByLabelText('Event name'), 'Second Summit')
    await user.click(screen.getByRole('button', { name: 'Save event' }))
    expect(adminCreate).toHaveBeenCalledWith({ name: 'Second Summit' })
    expect(await screen.findByText(/sign-up page is \/tickets\/second-summit/)).toBeInTheDocument()
  })
})

describe('Event card', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 8, 1, 12))
    Object.assign(site, { url: 'https://public.example', staff: true, permitted: true })
  })
  afterEach(() => vi.useRealTimers())

  it('says what is still missing, and how full the event is', async () => {
    const card = await showEvent({})
    expect(card.getByText('Still missing: date, venue, time, format.')).toBeInTheDocument()
    expect(card.getByText('No date yet')).toBeInTheDocument()
    expect(card.getByText('Sign-ups open')).toBeInTheDocument()
    expect(card.getByText('96 places left')).toBeInTheDocument()
    const bar = card.getByRole('progressbar', { name: 'Places confirmed for First Fest' })
    expect(bar).toHaveAttribute('aria-valuenow', '4')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(card.getByText('/tickets/first-fest')).toBeInTheDocument()
  })

  it.each([
    ['2026-09-11', null, '10 days to go'],
    ['2026-09-02', null, '1 day to go'],
    ['2026-09-01', null, 'Starts today'],
    ['2026-08-31', '2026-09-02', 'Happening now'],
    ['2026-08-01', null, 'Ended'],
  ])('counts down an event starting %s', async (starts_on, ends_on, expected) => {
    const card = await showEvent({ starts_on, ends_on, venue: 'Hall', time_label: '2 PM', format_label: 'Online' })
    expect(card.getByText(expected)).toBeInTheDocument()
    expect(card.queryByText(/Still missing/)).not.toBeInTheDocument()
  })

  it('handles closed sign-ups, over capacity and no limit', async () => {
    const card = await showEvent({ is_open_for_signup: false, capacity: 3 })
    expect(card.getByText('Sign-ups closed')).toBeInTheDocument()
    expect(card.getByText('Over capacity by 1')).toBeInTheDocument()
    expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3')
  })

  it('shows no progress bar when places are unlimited', async () => {
    const card = await showEvent({ capacity: null })
    expect(card.getByText('No limit on places')).toBeInTheDocument()
    expect(card.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('links to the public sign-up page and to the people, and copies the link', async () => {
    const user = userEvent.setup()
    const card = await showEvent({})
    expect(card.getByRole('link', { name: /Open sign-up page/ })).toHaveAttribute(
      'href', 'https://public.example/tickets/first-fest',
    )
    expect(card.getByRole('link', { name: 'View people' })).toHaveAttribute(
      'href', '/admin/submissions?tab=waitlist&event=first-fest',
    )
    await user.click(card.getByRole('button', { name: 'Copy sign-up link' }))
    expect(await card.findByText('Link copied.')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe('https://public.example/tickets/first-fest')
  })

  it('offers no public link it cannot know, and no people without permission', async () => {
    Object.assign(site, { url: '', permitted: false })
    const card = await showEvent({})
    expect(card.queryByRole('link')).not.toBeInTheDocument()
    expect(card.queryByRole('button', { name: 'Copy sign-up link' })).not.toBeInTheDocument()
    expect(card.getByText(/public site address is not configured/)).toBeInTheDocument()
  })

  it('offers to add the first event, and to retry a failed load', async () => {
    const user = userEvent.setup()
    adminList.mockRejectedValueOnce(new Error('down')).mockResolvedValue({ data: [] })
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('No events yet.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    expect(screen.getByLabelText('Event name')).toHaveFocus()
  })
})
