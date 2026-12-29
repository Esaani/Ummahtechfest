import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EventSignup from './EventSignup'

const getEvent = vi.fn()
const formProps = vi.fn()

vi.mock('../api/client', () => {
  class ApiError extends Error {
    constructor(code, message) {
      super(message)
      this.code = code
    }
  }
  return { ApiError, eventApi: { get: (...a) => getEvent(...a) } }
})
vi.mock('../components/FreeSeatForm', () => ({
  default: (props) => {
    formProps(props)
    return <div>sign-up form</div>
  },
}))

const open = { name: 'Second Summit', slug: 'second-summit', starts_on: '2028-05-02', ends_on: null, venue: 'Cape Coast', is_open_for_signup: true }

function renderAt(path = '/tickets/second-summit') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/tickets/:slug" element={<EventSignup />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Event sign-up page', () => {
  beforeEach(() => {
    getEvent.mockReset()
    formProps.mockReset()
  })

  it('names the event and gives the form that event, showing only the details it holds', async () => {
    getEvent.mockResolvedValue({ data: open })
    renderAt()
    expect(await screen.findByRole('heading', { name: 'Second Summit' })).toBeInTheDocument()
    expect(screen.getByText(/Cape Coast/)).toBeInTheDocument()
    expect(screen.getByText('sign-up form')).toBeInTheDocument()
    expect(formProps).toHaveBeenCalledWith({ eventSlug: 'second-summit' })
    expect(getEvent).toHaveBeenCalledWith('second-summit')
  })

  it('shows no form when sign-ups are closed', async () => {
    getEvent.mockResolvedValue({ data: { ...open, is_open_for_signup: false } })
    renderAt()
    expect(await screen.findByText('Sign-ups for this event are closed.')).toBeInTheDocument()
    expect(screen.queryByText('sign-up form')).not.toBeInTheDocument()
  })

  it('says so when the event does not exist', async () => {
    const { ApiError } = await import('../api/client')
    getEvent.mockRejectedValue(new ApiError('NOT_FOUND', 'x'))
    renderAt('/tickets/nope')
    expect(await screen.findByText('We could not find this event')).toBeInTheDocument()
    expect(screen.queryByText('sign-up form')).not.toBeInTheDocument()
  })
})
