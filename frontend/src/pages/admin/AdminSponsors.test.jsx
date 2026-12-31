import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminSponsors from './AdminSponsors'

const updateSection = vi.fn()

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    cmsApi: {
      adminSections: () => Promise.resolve({ data: [{ id: 's1', slug: 'sponsor-hero', content: { stat_value: '40', hero_image_url: '/a.png' } }] }),
      updateSection: (...a) => updateSection(...a),
    },
  }
})

describe('Sponsors page', () => {
  it('offers only what the public site uses', () => {
    render(<AdminSponsors />)
    expect(screen.queryByRole('button', { name: 'Table benefits' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /interested in|tiers/i })).not.toBeInTheDocument()
  })

  it('keeps hidden sponsor page values when the image is saved', async () => {
    updateSection.mockResolvedValue({})
    const user = userEvent.setup()
    render(<AdminSponsors />)
    await user.click(await screen.findByRole('button', { name: 'Save sponsor page' }))
    expect(updateSection).toHaveBeenCalledWith('s1', { content: expect.objectContaining({ stat_value: '40', hero_image_url: '/a.png' }) })
  })
})
