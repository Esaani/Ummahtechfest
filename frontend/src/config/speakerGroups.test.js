import { describe, expect, it } from 'vitest'
import { SPEAKER_GROUPS, groupSpeakers } from './speakerGroups'

describe('groupSpeakers', () => {
  const s = (name, group) => ({ id: name, name, group })

  it('orders groups as configured and skips empty ones', () => {
    const out = groupSpeakers([s('a', 'moderator'), s('b', 'panelist'), s('c', 'panelist')])
    expect(out.map((g) => g.value)).toEqual(['panelist', 'moderator'])
    expect(out[0].speakers.map((x) => x.name)).toEqual(['b', 'c'])
  })

  it('puts missing or unknown groups under plain speakers', () => {
    const out = groupSpeakers([s('a'), s('b', 'vip')])
    expect(out).toHaveLength(1)
    expect(out[0].value).toBe('speaker')
    expect(out[0].speakers).toHaveLength(2)
  })

  it('returns nothing when there are no speakers', () => {
    expect(groupSpeakers([])).toEqual([])
  })

  it('exposes the same values the backend accepts', () => {
    expect(SPEAKER_GROUPS.map((g) => g.value).sort()).toEqual(['moderator', 'panelist', 'speaker', 'workshop'])
  })
})
