import { describe, expect, it } from 'vitest'
import { validateSpeakerStep1 } from './formValidation'

describe('speaker application, step 1', () => {
  it('asks for a role once, through "Your role"', () => {
    expect(Object.keys(validateSpeakerStep1({})).filter((key) => /role/i.test(key))).toEqual(['roleKey'])
  })
})
