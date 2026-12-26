import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SpeakerSocials from './SpeakerSocials'

describe('SpeakerSocials', () => {
  it('renders only the links a speaker has', () => {
    render(<SpeakerSocials speaker={{ name: 'Ada', linkedin_url: 'https://linkedin.com/in/ada', x_url: '' }} />)
    expect(screen.getByLabelText('Ada on LinkedIn')).toHaveAttribute('href', 'https://linkedin.com/in/ada')
    expect(screen.queryByLabelText('Ada on X (Twitter)')).toBeNull()
  })

  it('never renders a non-web link', () => {
    const { container } = render(<SpeakerSocials speaker={{ name: 'Ada', linkedin_url: 'javascript:alert(1)' }} />)
    expect(container.querySelector('a')).toBeNull()
  })

  it('renders nothing without links', () => {
    const { container } = render(<SpeakerSocials speaker={{ name: 'Ada' }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
