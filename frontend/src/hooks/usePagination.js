import { useState } from 'react'

export const STAFF_PAGE_SIZE = 10

/**
 * Pages a list that is already fully loaded. `items` must keep the same identity until the data changes.
 * A new `resetKey` (a filter) goes back to page 1, and a page emptied by a delete moves back.
 * `reveal(id)` turns to the page holding that item once the updated list arrives.
 */
export function usePagination(items, { pageSize = STAFF_PAGE_SIZE, resetKey = '' } = {}) {
  const [state, setState] = useState({ page: 1, resetKey })
  const [pending, setPending] = useState(null)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const page = state.resetKey === resetKey ? Math.min(state.page, totalPages) : 1

  // Adjusting state while rendering, so a wrong page is never painted.
  if (state.resetKey !== resetKey) {
    setState({ page: 1, resetKey })
    setPending(null)
  } else if (pending && pending.from !== items) {
    const index = items.findIndex((item) => item.id === pending.id)
    if (index >= 0) setState({ page: Math.floor(index / pageSize) + 1, resetKey })
    setPending(null)
  } else if (items.length && state.page > totalPages) {
    setState({ page: totalPages, resetKey })
  }

  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    meta: { page, page_size: pageSize, total: items.length, total_pages: totalPages },
    setPage: (next) => setState({ page: next, resetKey }),
    reveal: (id) => {
      if (id) setPending({ id, from: items })
    },
  }
}
