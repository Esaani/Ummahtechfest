import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminSubmissions from './AdminSubmissions'
import { downloadCsv } from '../../api/client'

const waitlist = vi.fn()
const updateEntry = vi.fn()

const EVENTS = [
  { id: 'e1', name: 'First Fest', slug: 'first-fest', capacity: 100, is_open_for_signup: true, confirmed_count: 4, waitlist_count: 9 },
  { id: 'e2', name: 'Second Summit', slug: 'second-summit', capacity: null, is_open_for_signup: true, confirmed_count: 0, waitlist_count: 1 },
]

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    downloadCsv: vi.fn(),
    eventApi: { adminList: () => Promise.resolve({ data: EVENTS }) },
    outreachApi: {
      adminSponsorInquiries: vi.fn().mockResolvedValue({ data: [], meta: null }),
      adminSpeakerApplications: vi.fn().mockResolvedValue({ data: [], meta: null }),
      adminTicketWaitlist: (...args) => waitlist(...args),
      updateTicketWaitlist: (...args) => updateEntry(...args),
    },
    volunteerApi: { adminApplications: vi.fn(), adminRoles: vi.fn().mockResolvedValue({ data: [] }) },
  }
})

const row = (n) => ({
  id: `id-${n}`, full_name: `Person ${n}`, email: `p${n}@example.com`, phone: '', attendee_type: '',
  organisation: '', status: 'new', created_at: '2026-12-01T10:00:00Z',
})

const reply = (page, total = 60) => ({
  data: [row(page)],
  meta: { page, page_size: 10, total, total_pages: Math.ceil(total / 10) },
})

describe('Submissions list', () => {
  beforeEach(() => {
    waitlist.mockReset()
    updateEntry.mockReset()
    waitlist.mockImplementation(async ({ page }) => reply(page))
  })

  it('shows the position and moves between pages', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    expect(await screen.findByText('Page 1 of 6')).toBeInTheDocument()
    expect(screen.getByText(/Showing 1–10 of 60/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 6')).toBeInTheDocument()
    expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 10 }))
  })

  it('searches after a pause and filters by status, both from the first page', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    await screen.findByText('Page 1 of 6')
    await user.type(screen.getByRole('searchbox'), 'kwame')
    await waitFor(() => expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'kwame', page: 1 })))
    await user.selectOptions(screen.getByLabelText('Status'), 'contacted')
    await waitFor(() => expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'contacted', q: 'kwame' })))
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    await waitFor(() => expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ status: '', q: '' })))
  })

  it('downloads the list on screen, with its filters', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: 'Download CSV' }))
    expect(downloadCsv).toHaveBeenLastCalledWith('/outreach/admin/sponsor-inquiries/export/?status=all')
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    await screen.findByText('Page 1 of 6')
    await user.selectOptions(screen.getByLabelText('Status'), 'contacted')
    await user.click(screen.getByRole('button', { name: 'Download CSV' }))
    expect(downloadCsv).toHaveBeenLastCalledWith(
      '/outreach/admin/ticket-waitlist/export/?event=first-fest&status=contacted&exclude_status=confirmed',
    )
  })

  it('says so when nothing matches', async () => {
    waitlist.mockImplementation(async ({ q }) =>
      q ? { data: [], meta: { page: 1, page_size: 10, total: 0, total_pages: 1 } } : reply(1),
    )
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    await screen.findByText('Page 1 of 6')
    await user.type(screen.getByRole('searchbox'), 'nobody')
    expect(await screen.findByText('Nothing matches these filters.')).toBeInTheDocument()
  })
})

describe('Events on the waitlist and confirmed tabs', () => {
  beforeEach(() => {
    waitlist.mockReset()
    updateEntry.mockReset()
    waitlist.mockImplementation(async ({ page = 1 }) => reply(page, 1))
  })

  it('shows the waitlist without confirmed people, for the first event', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    expect(await screen.findByText(/4 confirmed of 100 places/)).toBeInTheDocument()
    await waitFor(() =>
      expect(waitlist).toHaveBeenLastCalledWith(
        expect.objectContaining({ event: 'first-fest', excludeStatus: 'confirmed' }),
      ),
    )
  })

  it('shows only confirmed people on the Confirmed tab, and follows the event picker', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /^how_to_reg\s*Confirmed attendees$/ }))
    await waitFor(() =>
      expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'first-fest', status: 'confirmed' })),
    )
    expect(screen.queryByLabelText('Status')).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Event'), 'second-summit')
    await waitFor(() =>
      expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'second-summit', status: 'confirmed' })),
    )
  })

  it('moves a person off the waitlist when they are confirmed, and says so', async () => {
    updateEntry.mockResolvedValue({ data: { ...row(1), status: 'confirmed' }, meta: { over_capacity: false } })
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    await screen.findByText('Person 1')
    const rowStatus = screen.getAllByRole('combobox').find((el) => el.value === 'new' && el.closest('tr'))
    await user.selectOptions(rowStatus, 'confirmed')
    await user.click(await screen.findByRole('button', { name: /apply|save|update/i }))
    expect(await screen.findByText(/is confirmed and moved to Confirmed attendees/)).toBeInTheDocument()
    expect(screen.queryByText('Person 1')).not.toBeInTheDocument()
  })

  it('opens on the tab and event named in the address', async () => {
    window.history.pushState({}, '', '/admin/submissions?tab=waitlist&event=second-summit')
    try {
      render(<AdminSubmissions />)
      await waitFor(() => expect(screen.getByLabelText('Event')).toHaveValue('second-summit'))
      expect(waitlist).toHaveBeenLastCalledWith(expect.objectContaining({ event: 'second-summit' }))
    } finally {
      window.history.pushState({}, '', '/')
    }
  })

  it('falls back to the first event when the address names an unknown one', async () => {
    window.history.pushState({}, '', '/admin/submissions?tab=waitlist&event=gone')
    try {
      render(<AdminSubmissions />)
      await waitFor(() => expect(screen.getByLabelText('Event')).toHaveValue('first-fest'))
    } finally {
      window.history.pushState({}, '', '/')
    }
  })

  it('gives attendee type and attendance their own columns, and pins the status column', async () => {
    waitlist.mockResolvedValue({ data: [{ ...row(1), phone: '+233 20 000 0000', organisation: 'Ummah Labs' }], meta: null })
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    expect(await screen.findByText('+233 20 000 0000')).toBeInTheDocument()
    expect(screen.getByText('Ummah Labs')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'p1@example.com' })).toHaveAttribute('title', 'p1@example.com')
    expect(screen.getByRole('columnheader', { name: 'Attendee type' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Attending' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Status' })).toHaveClass('sticky-end')
  })

  it('leaves adding and editing events to the Events page', async () => {
    const user = userEvent.setup()
    render(<AdminSubmissions />)
    await user.click(screen.getByRole('button', { name: /ticket waitlist/i }))
    await screen.findByText(/4 confirmed of 100 places/)
    expect(screen.queryByRole('button', { name: 'Add event' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit details' })).not.toBeInTheDocument()
  })
})
