import { describe, expect, it } from 'vitest'
import { COUNTRIES } from './countries'

describe('countries', () => {
  it('puts Ghana first and names every country once', () => {
    expect(COUNTRIES[0]).toBe('Ghana')
    expect(COUNTRIES).toContain('Nigeria')
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length)
    expect(COUNTRIES.every((name) => name.length > 2)).toBe(true)
  })
})
