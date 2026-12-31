import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Tickets from './Tickets'
import { eventApi } from '../api/client'

vi.mock('../api/client', () => ({ ApiError: class extends Error {}, eventApi: { current: vi.fn() }, outreachApi: {} }))

const show = async (event) => {
  eventApi.current.mockResolvedValue({ data: event })
  render(<MemoryRouter><Tickets /></MemoryRouter>)
}

describe('Tickets', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the active event and its sign-up form', async () => {
    await show({ name: 'Summit', slug: 'summit', venue: 'Accra Hall', description: 'A day of talks', image_url: 'https://media.example.com/a.jpg', starts_on: '2027-01-15', is_open_for_signup: true })
    expect(await screen.findByRole('button', { name: 'Register for free' })).toBeTruthy()
    expect(screen.getByText('Summit')).toBeTruthy()
    expect(screen.getByText('A day of talks')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Summit' }).getAttribute('src')).toBe('https://media.example.com/a.jpg')
    expect(screen.getAllByText('Accra Hall').length).toBeGreaterThan(0)
  })

  it('hides the form when sign-ups are closed', async () => {
    await show({ name: 'Summit', slug: 'summit', is_open_for_signup: false })
    expect(await screen.findByText('Sign-ups for this event are closed.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Register for free' })).toBeNull()
  })
})
