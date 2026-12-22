import { describe, expect, it } from 'vitest'
import { addDays, countdown, daysUntil } from './date'

describe('daysUntil', () => {
  it('computes whole calendar days accurately', () => {
    expect(daysUntil('2026-05-10', '2026-05-10')).toBe(0)
    expect(daysUntil('2026-05-11', '2026-05-10')).toBe(1)
    expect(daysUntil('2026-05-07', '2026-05-10')).toBe(-3)
  })

  it('handles leap years and year boundaries', () => {
    expect(daysUntil('2024-03-01', '2024-02-28')).toBe(2)
    expect(daysUntil('2025-03-01', '2025-02-28')).toBe(1)
    expect(daysUntil('2027-01-02', '2026-12-30')).toBe(3)
  })

  it('is unaffected by DST transition dates', () => {
    // US spring forward (2026-03-08) & fall back (2026-11-01)
    expect(daysUntil('2026-03-09', '2026-03-07')).toBe(2)
    expect(daysUntil('2026-11-02', '2026-10-31')).toBe(2)
    // EU spring forward (2026-03-29) & fall back (2026-10-25)
    expect(daysUntil('2026-03-30', '2026-03-28')).toBe(2)
    expect(daysUntil('2026-10-26', '2026-10-24')).toBe(2)
    // Full year spanning both transitions
    expect(daysUntil('2027-03-01', '2026-03-01')).toBe(365)
  })
})

describe('addDays', () => {
  it('adds and subtracts days across months, leap days, and years', () => {
    expect(addDays('2026-05-10', 0)).toBe('2026-05-10')
    expect(addDays('2026-05-10', 5)).toBe('2026-05-15')
    expect(addDays('2026-05-02', -5)).toBe('2026-04-27')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('handles DST-adjacent dates consistently', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09')
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02')
  })
})

describe('countdown', () => {
  it('formats relative labels', () => {
    expect(countdown('2026-05-10', '2026-05-10')).toBe('Today')
    expect(countdown('2026-05-11', '2026-05-10')).toBe('Tomorrow')
    expect(countdown('2026-05-09', '2026-05-10')).toBe('Yesterday')
    expect(countdown('2026-05-15', '2026-05-10')).toBe('in 5 days')
    expect(countdown('2026-05-07', '2026-05-10')).toBe('3 days ago')
  })
})
