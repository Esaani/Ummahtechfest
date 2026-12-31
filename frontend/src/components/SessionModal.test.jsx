import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SessionModal from './SessionModal'

const session = { time: '2:00 PM', title: 'Opening', location: '', track: '', description: '', outcomes: [], speaker: null }

describe('SessionModal', () => {
  it('shows no invented speaker, description or links for a bare session', () => {
    render(<SessionModal isOpen onClose={() => {}} session={session} />)
    const dialog = screen.getByRole('dialog', { name: 'Opening' })
    expect(dialog.textContent).toBe('close2:00 PMOpening')
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('shows what staff entered', () => {
    const full = { ...session, description: 'About it', outcomes: ['Learn a thing'], speaker: { name: 'Amina Yusuf', role: 'Engineer' } }
    render(<SessionModal isOpen onClose={() => {}} session={full} />)
    for (const text of ['About it', 'Learn a thing', 'Amina Yusuf', 'Engineer']) expect(screen.getByText(text)).toBeTruthy()
  })
})
