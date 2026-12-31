import { describe, expect, it } from 'vitest'
import { formatEventTime, parseEventTime } from './eventTime'

describe('event time', () => {
  it('writes picked times one way and reads them back', () => {
    for (const [start, end, label] of [
      ['13:30', '16:00', '1:30 - 4:00 PM GMT'],
      ['09:00', '13:00', '9:00 AM - 1:00 PM GMT'],
      ['00:15', '', '12:15 AM GMT'],
    ]) {
      expect(formatEventTime(start, end)).toBe(label)
      expect(parseEventTime(label)).toEqual({ start, end })
    }
  })

  it('leaves other wording alone', () => {
    expect(parseEventTime('All afternoon')).toEqual({ start: '', end: '' })
    expect(formatEventTime('', '16:00')).toBe('')
  })
})
