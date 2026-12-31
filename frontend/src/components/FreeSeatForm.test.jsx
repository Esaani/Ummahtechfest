import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

let impl = async () => ({})
const calls = []
const submit = (...a) => { calls.push(a); return impl(...a) }
vi.mock('../api/client', async (orig) => {
  const actual = await orig()
  return { ...actual, outreachApi: { submitTicketWaitlist: (...a) => submit(...a) } }
})

import { ApiError } from '../api/client'
import FreeSeatForm from './FreeSeatForm'

function fill(name, email) {
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: name } })
  fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: email } })
}

describe('FreeSeatForm', () => {
  beforeEach(() => { calls.length = 0; impl = async () => ({}) })

  it('does not submit an invalid form', () => {
    render(<FreeSeatForm />)
    fill('A', 'not-an-email')
    fireEvent.click(screen.getByRole('button', { name: /register for free/i }))
    expect(calls).toHaveLength(0)
    expect(screen.getByText(/valid email/i)).toBeInTheDocument()
  })

  it('shows success only after the server confirms, and sends the attendee details', async () => {
    impl = async () => ({ data: {} })
    render(<FreeSeatForm />)
    fill('Kojo Mensah', 'kojo@example.com')
    fireEvent.change(screen.getByLabelText(/how will you attend/i), { target: { value: 'online' } })
    expect(screen.queryByText(/you're on the list/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /register for free/i }))
    expect(await screen.findByText(/you're on the list/i)).toBeInTheDocument()
    expect(calls[0][0]).toMatchObject({ full_name: 'Kojo Mensah', email: 'kojo@example.com', attendance_mode: 'online', attendee_type: 'student' })
  })

  it('shows a duplicate-email error on the field and not the success state', async () => {
    impl = async () => { throw new ApiError('VALIDATION_ERROR', 'Please check your input.', { email: ['This email is already registered.'] }) }
    render(<FreeSeatForm />)
    fill('Kojo Mensah', 'kojo@example.com')
    fireEvent.click(screen.getByRole('button', { name: /register for free/i }))
    await waitFor(() => expect(screen.getByText(/already registered/i)).toBeInTheDocument())
    expect(screen.queryByText(/you're on the list/i)).toBeNull()
  })
})
