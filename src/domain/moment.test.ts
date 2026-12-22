import { describe, expect, it } from 'vitest'
import type { Visit } from '@/models'
import { currentMoment, nextVisit } from './moment'

const visit = (date: string, more: Partial<Visit> = {}): Visit => ({
  id: date, title: 'Trip', date, householdIds: [], personIds: [], createdAt: 1, updatedAt: 1, ...more,
})
const kind = (visits: Visit[], today: string) => currentMoment(visits, today).kind

describe('currentMoment', () => {
  const v = visit('2026-12-26')
  it('follows a one-day visit', () => {
    expect(kind([v], '2026-12-24')).toBe('day')
    expect(kind([v], '2026-12-25')).toBe('eve')
    expect(kind([v], '2026-12-26')).toBe('room')
    expect(kind([v], '2026-12-27')).toBe('home')
    expect(kind([v], '2027-01-09')).toBe('home')
    expect(kind([v], '2027-01-10')).toBe('day')
  })
  it('stays in the room for a longer stay', () => {
    const long = visit('2026-12-26', { endDate: '2027-01-05' })
    expect(kind([long], '2027-01-05')).toBe('room')
    expect(kind([long], '2027-01-06')).toBe('home')
  })
  it('goes quiet once the visit is closed, even mid-stay', () => {
    const closed = visit('2026-12-26', { endDate: '2027-01-05', closedAt: 1 })
    expect(kind([closed], '2026-12-28')).toBe('day')
  })
  it('puts tomorrow’s visit ahead of asking about the last one', () => {
    expect(kind([visit('2026-12-20'), v], '2026-12-25')).toBe('eve')
  })
  it('asks about the most recent visit first', () => {
    const m = currentMoment([visit('2026-12-20'), visit('2026-12-22')], '2026-12-24')
    expect(m.kind === 'home' && m.visit.date).toBe('2026-12-22')
  })
  it('finds the next visit', () => {
    expect(nextVisit([visit('2027-02-01'), v], '2026-12-20')?.date).toBe('2026-12-26')
    expect(nextVisit([v], '2026-12-26')).toBeUndefined()
  })
})
