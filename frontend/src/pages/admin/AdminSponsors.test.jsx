import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminSponsors from './AdminSponsors'

const update = vi.fn()
const updateSection = vi.fn()
const OPTION = { id: 'p1', slug: 'gold', name: 'Gold', price_display: '₵15,000', sort_order: 1, is_published: true, show_on_inquiry_form: true }

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    cmsApi: {
      adminSponsorshipPackages: () => Promise.resolve({ data: [OPTION] }),
      updateSponsorshipPackage: (...a) => update(...a),
      adminSections: () => Promise.resolve({ data: [{ id: 's1', slug: 'sponsor-hero', content: { stat_value: '40', hero_image_url: '/a.png' } }] }),
      updateSection: (...a) => updateSection(...a),
    },
  }
})

describe('Sponsors page', () => {
  it('saves only what is on screen, leaving stored prices alone', async () => {
    update.mockResolvedValue({})
    const user = userEvent.setup()
    render(<AdminSponsors />)
    expect(screen.queryByRole('button', { name: 'Table benefits' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(update).toHaveBeenCalledWith('p1', { slug: 'gold', name: 'Gold', show_on_inquiry_form: true, sort_order: 1, is_published: true })
  })

  it('keeps hidden sponsor page values when the image is saved', async () => {
    updateSection.mockResolvedValue({})
    const user = userEvent.setup()
    render(<AdminSponsors />)
    await user.click(screen.getByRole('button', { name: 'Sponsor page' }))
    await user.click(await screen.findByRole('button', { name: 'Save sponsor page' }))
    expect(updateSection).toHaveBeenCalledWith('s1', { content: expect.objectContaining({ stat_value: '40', hero_image_url: '/a.png' }) })
  })
})
