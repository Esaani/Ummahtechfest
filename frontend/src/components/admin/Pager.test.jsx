import { describe, it, expect } from 'vitest'
import { render, screen, act, renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import Pager from './Pager'
import { usePagination } from '../../hooks/usePagination'

const list = (count) => Array.from({ length: count }, (_, i) => ({ id: `id-${i + 1}` }))

function Demo({ count }) {
  const [items] = useState(() => list(count))
  const pages = usePagination(items)
  return (
    <>
      <ul>
        {pages.items.map((item) => (
          <li key={item.id}>{item.id}</li>
        ))}
      </ul>
      <Pager meta={pages.meta} onPage={pages.setPage} />
    </>
  )
}

const setup = (count) =>
  renderHook(({ items, resetKey }) => usePagination(items, { resetKey }), {
    initialProps: { items: list(count), resetKey: '' },
  })

describe('usePagination', () => {
  it('goes back to the first page when the filter changes', () => {
    const { result, rerender } = setup(25)
    const items = list(25)
    rerender({ items, resetKey: '' })
    act(() => result.current.setPage(3))
    expect(result.current.items).toHaveLength(5)
    rerender({ items, resetKey: 'paid' })
    expect(result.current.meta.page).toBe(1)
  })

  it('moves back when a delete empties the last page', () => {
    const { result, rerender } = setup(21)
    act(() => result.current.setPage(3))
    rerender({ items: list(20), resetKey: '' })
    expect(result.current.meta.page).toBe(2)
    rerender({ items: list(21), resetKey: '' })
    expect(result.current.meta.page).toBe(2)
  })

  it('turns to an added item when the updated list arrives', () => {
    const { result, rerender } = setup(20)
    act(() => result.current.reveal('id-21'))
    expect(result.current.meta.page).toBe(1)
    rerender({ items: list(21), resetKey: '' })
    expect(result.current.meta.page).toBe(3)
    expect(result.current.items.map((i) => i.id)).toEqual(['id-21'])
  })
})

describe('Pager', () => {
  it('shows ten at a time and moves between pages', async () => {
    const user = userEvent.setup()
    render(<Demo count={43} />)
    expect(screen.getByText('Showing 1–10 of 43')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Showing 11–20 of 43')).toBeInTheDocument()
    expect(screen.getByText('id-11')).toBeInTheDocument()
  })

  it('has no buttons when there is one page', () => {
    render(<Demo count={7} />)
    expect(screen.getByText('Showing 1–7 of 7')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
