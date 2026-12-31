import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, volunteerApi } from '../api/client'
import VolunteerApply from './VolunteerApply'

const fill = (element, value) => fireEvent.change(element, { target: { value } })
const next = () => fireEvent.click(screen.getByRole('button', { name: /continue|review application/i }))

async function completeForm(container) {
  fireEvent.click(await screen.findByRole('checkbox', { name: /media team/i }))
  next()
  fill(screen.getByLabelText('Full name'), 'Amina Mensah')
  fill(screen.getByLabelText('Email'), 'amina@example.com')
  fill(screen.getByLabelText('City'), 'Accra')
  fill(screen.getByPlaceholderText(/software engineer/i), 'Student')
  next()
  container.querySelectorAll('textarea').forEach((area) => fill(area, 'I like helping at events.'))
  const [photo, cv] = container.querySelectorAll('input[type="file"]')
  fireEvent.change(photo, { target: { files: [new File(['x'], 'me.png', { type: 'image/png' })] } })
  fireEvent.change(cv, { target: { files: [new File(['x'], 'cv.pdf', { type: 'application/pdf' })] } })
  next()
  fireEvent.click(screen.getByRole('button', { name: 'Monday' }))
  next()
  fireEvent.click(screen.getByRole('checkbox', { name: /code of conduct/i }))
}

describe('VolunteerApply server errors', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    vi.spyOn(volunteerApi, 'listPathways').mockResolvedValue({
      data: [{ id: '1', name: 'Media team', category: 'creative_media' }],
    })
  })

  it('returns to the step with the rejected field and shows why', async () => {
    vi.spyOn(volunteerApi, 'submitApplication').mockRejectedValue(
      new ApiError('VALIDATION_ERROR', 'Invalid input.', { email: ['An application with this email already exists.'] }),
    )
    const { container } = render(<MemoryRouter><VolunteerApply /></MemoryRouter>)
    await completeForm(container)
    fireEvent.click(screen.getByRole('button', { name: /submit application/i }))

    expect(await screen.findByText('Email: An application with this email already exists.')).toBeTruthy()
    expect(screen.getByText('Contact details')).toBeTruthy()
  })

  it('does not name the spam trap anything autofill would recognise', async () => {
    const { container } = render(<MemoryRouter><VolunteerApply /></MemoryRouter>)
    await screen.findByText('Media team')
    expect(container.querySelector('input[name="website"], input#website')).toBeNull()
  })

  it('points out a bad phone number and a link without https before moving on', async () => {
    const { container } = render(<MemoryRouter><VolunteerApply /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('checkbox', { name: /media team/i }))
    next()
    fill(screen.getByLabelText('Full name'), 'Amina Mensah')
    fill(screen.getByLabelText('Email'), 'amina@example.com')
    fill(screen.getByLabelText('City'), 'Accra')
    fill(screen.getByLabelText('Occupation'), 'Student')
    fill(screen.getByLabelText('Phone'), 'call me')
    next()
    expect(screen.getByText('Enter a valid phone number.')).toBeTruthy()
    fill(screen.getByLabelText('Phone'), '+233 20 000 0000')
    next()
    fill(screen.getByLabelText('LinkedIn (optional)'), 'linkedin.com/in/amina')
    fill(container.querySelector('textarea'), 'Events')
    next()
    expect(screen.getByText('Enter a full link starting with https://')).toBeTruthy()
  })
})
