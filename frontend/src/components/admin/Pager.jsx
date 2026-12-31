/** "Showing 1–10 of 43" with Previous and Next. `meta` has the shape the staff list API returns. */
export default function Pager({ meta, onPage, disabled = false, label = 'Pages' }) {
  if (!meta || !meta.total) return null
  const { page, page_size: size, total, total_pages: pages } = meta
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-between gap-4" aria-label={label}>
      <p className="body-md text-sm text-on-surface-variant" aria-live="polite">
        Showing {(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-3">
          <button type="button" className="admin-btn" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </button>
          <span className="body-md text-sm text-on-surface-variant">
            Page {page} of {pages}
          </span>
          <button type="button" className="admin-btn" disabled={disabled || page >= pages} onClick={() => onPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </nav>
  )
}
