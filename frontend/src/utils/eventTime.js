// The public reads an event's time as text ("1:30 - 4:00 PM GMT"). Staff pick it from time fields, so it
// is always written the same way.

function parts(value) {
  const [h, m] = value.split(':').map(Number)
  return { clock: `${h % 12 || 12}:${String(m).padStart(2, '0')}`, period: h < 12 ? 'AM' : 'PM' }
}

export function formatEventTime(start, end) {
  if (!start) return ''
  const a = parts(start)
  if (!end) return `${a.clock} ${a.period} GMT`
  const b = parts(end)
  return `${a.clock}${a.period === b.period ? '' : ` ${a.period}`} - ${b.clock} ${b.period} GMT`
}

function to24(hour, minute, period) {
  const h = (Number(hour) % 12) + (period.toUpperCase() === 'PM' ? 12 : 0)
  return `${String(h).padStart(2, '0')}:${minute}`
}

/** The picker values for a saved label; both empty when the label was typed some other way. */
export function parseEventTime(label) {
  const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?(?:\s*[-–—]\s*(\d{1,2}):(\d{2})\s*(AM|PM))?\s*GMT\s*$/i.exec(label || '')
  if (!match || !(match[3] || match[6])) return { start: '', end: '' }
  const [, h1, m1, p1, h2, m2, p2] = match
  return { start: to24(h1, m1, p1 || p2), end: h2 ? to24(h2, m2, p2) : '' }
}
