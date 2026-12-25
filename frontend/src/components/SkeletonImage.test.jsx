import { describe, expect, it } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import SkeletonImage from './SkeletonImage'

describe('SkeletonImage', () => {
  it('shows the image after load and keeps it visible', () => {
    const { container } = render(<SkeletonImage src="/a.jpg" alt="a" />)
    const img = container.querySelector('img')
    expect(img.className).toContain('opacity-0')
    fireEvent.load(img)
    expect(container.querySelector('img').className).toContain('opacity-100')
  })

  it('treats a new src as not loaded yet, then loads it', () => {
    const { container, rerender } = render(<SkeletonImage src="/a.jpg" alt="a" />)
    fireEvent.load(container.querySelector('img'))
    rerender(<SkeletonImage src="/b.jpg" alt="a" />)
    expect(container.querySelector('img').className).toContain('opacity-0')
    fireEvent.load(container.querySelector('img'))
    expect(container.querySelector('img').className).toContain('opacity-100')
  })
})
