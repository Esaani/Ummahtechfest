import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminSpeakers from './AdminSpeakers'

const speakers = Array.from({ length: 11 }, (_, i) => ({
  id: `s${i + 1}`, name: `Speaker ${i + 1}`, role: 'Engineer', sort_order: i, is_published: true,
}))
const remove = vi.fn()

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    cmsApi: {
      adminSpeakers: () => Promise.resolve({ data: [...speakers] }),
      deleteSpeaker: (id) => remove(id),
    },
  }
})

describe('Speakers list paging', () => {
  it('shows ten speakers, and steps back when the only one on the last page is removed', async () => {
    remove.mockImplementation(async () => {
      speakers.pop()
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<AdminSpeakers />)
    expect(await screen.findByText('Showing 1–10 of 11')).toBeInTheDocument()
    expect(screen.queryByText('Speaker 11')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Speaker 11')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Showing 1–10 of 10')).toBeInTheDocument()
    expect(screen.getByText('Speaker 10')).toBeInTheDocument()
  })
})
