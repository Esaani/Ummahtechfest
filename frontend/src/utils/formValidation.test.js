import { describe, expect, it } from 'vitest'
import {
  isValidEmail,
  unsafeTextError,
  validateCvFile,
  validatePersonName,
  validatePhotoFile,
  validateSponsorInquiry, assetLinkError, phoneError, webLinkError } from './formValidation'

describe('formValidation', () => {
  it('accepts real names from many languages', () => {
    for (const n of ['Ama Serwaa', "Zoë O'Neil", 'Ibn Al-Hassan', 'Ngũgĩ wa Thiong’o', 'محمد علي']) {
      expect(validatePersonName(n)).toBe('')
    }
  })

  it('rejects names with digits, symbols or markup', () => {
    for (const n of ['12345', 'Ada <b>', 'x; DROP TABLE', 'A', '!!!', 'Bot 007']) {
      expect(validatePersonName(n)).not.toBe('')
    }
  })

  it('rejects malformed emails', () => {
    for (const e of ['a..b@x.com', 'x@y', 'no at.com', ' ']) expect(isValidEmail(e)).toBe(false)
    expect(isValidEmail('ama@example.com')).toBe(true)
  })

  it('flags markup and script but allows normal punctuation', () => {
    expect(unsafeTextError('<script>alert(1)</script>')).not.toBe('')
    expect(unsafeTextError('click javascript:alert(1)')).not.toBe('')
    expect(unsafeTextError('We build AI & tech for the Ummah, 2 < 3 is fine!')).toBe('')
  })

  it('checks uploaded file type and size', () => {
    const big = { name: 'cv.pdf', size: 11 * 1024 * 1024 }
    expect(validateCvFile({ name: 'cv.exe', size: 10 })).not.toBe('')
    expect(validateCvFile(big)).not.toBe('')
    expect(validateCvFile({ name: 'cv.PDF', size: 1000 })).toBe('')
    expect(validatePhotoFile({ name: 'me.gif', size: 10, type: 'image/gif' })).not.toBe('')
    expect(validatePhotoFile({ name: 'me.png', size: 10, type: 'image/png' })).toBe('')
  })

  it('sponsor enquiry rejects markup in company and message', () => {
    const errors = validateSponsorInquiry({
      full_name: 'Ada Lovelace', company_name: '<b>Evil</b>', email: 'ada@example.com', phone: '', requirements: 'ok',
    })
    expect(errors.company_name).toBeTruthy()
  })
})

describe('links and phone numbers', () => {
  it('accepts web links and, for images, paths on this site', () => {
    expect(webLinkError('')).toBe('')
    expect(webLinkError(' https://linkedin.com/in/amina ')).toBe('')
    for (const bad of ['linkedin.com/in/amina', 'https://nodot', 'javascript:alert(1)', 'https://a b.com']) {
      expect(webLinkError(bad)).not.toBe('')
    }
    expect(assetLinkError('/assets/images/hero.webp')).toBe('')
    expect(assetLinkError('http://localhost:8000/media/a.png')).toBe('')
    expect(assetLinkError('hero.webp')).not.toBe('')
  })

  it('checks a phone number only when one is given', () => {
    expect(phoneError('')).toBe('')
    expect(phoneError('+233 (0)20-491-0490')).toBe('')
    expect(phoneError('call me')).not.toBe('')
  })
})
