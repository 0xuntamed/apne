import { describe, expect, it } from 'vitest'
import type { Birth } from '@/models'
import { ageOn, formatAge, sinceLastMet, yearsBetween } from './age'

describe('yearsBetween', () => {
  it('counts completed years', () => {
    expect(yearsBetween('2000-01-01', '2026-01-01')).toBe(26)
  })
  it('respects the month and day', () => {
    expect(yearsBetween('2000-06-15', '2026-06-14')).toBe(25)
    expect(yearsBetween('2000-06-15', '2026-06-15')).toBe(26)
  })
})

describe('ageOn', () => {
  const today = '2026-11-26'
  it('handles an exact date', () => {
    const b: Birth = { kind: 'date', date: '2022-04-10' }
    expect(ageOn(b, today)).toEqual({ years: 4, approx: false })
  })
  it('handles year-only as approximate', () => {
    const b: Birth = { kind: 'year', year: 1994 }
    expect(ageOn(b, today)).toEqual({ years: 32, approx: true })
  })
  it('handles approx-as-of', () => {
    const b: Birth = { kind: 'approx', approxAge: 74, asOf: '2026-01-01' }
    expect(ageOn(b, today)).toEqual({ years: 74, approx: true })
  })
  it('never goes negative for a future birth', () => {
    const b: Birth = { kind: 'date', date: '2027-01-01' }
    expect(ageOn(b, today)?.years).toBe(0)
  })
  it('returns null without birth', () => {
    expect(ageOn(undefined, today)).toBeNull()
  })
})

describe('formatAge', () => {
  it('marks approximate ages', () => {
    expect(formatAge({ years: 30, approx: true })).toBe('~30')
    expect(formatAge({ years: 30, approx: false })).toBe('30')
  })
})

describe('sinceLastMet', () => {
  it('describes the change', () => {
    const b: Birth = { kind: 'date', date: '2022-04-10' }
    expect(sinceLastMet(b, '2024-12-20', '2026-11-26')).toBe(
      'was 2 when you last met · now 4',
    )
  })
  it('is null when age is unchanged', () => {
    const b: Birth = { kind: 'date', date: '1994-03-18' }
    expect(sinceLastMet(b, '2026-06-01', '2026-11-26')).toBeNull()
  })
  it('is null without a last-met date', () => {
    const b: Birth = { kind: 'date', date: '2022-04-10' }
    expect(sinceLastMet(b, undefined, '2026-11-26')).toBeNull()
  })
})
