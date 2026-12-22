import { describe, expect, it } from 'vitest'
import type { ReviewCard } from '@/models'
import { testFamily } from './demo.fixture'
import { doneToday, personForToday } from './today'

const ON = '2026-12-25'
const { people, family } = testFamily()
const card = (personId: string, dueAt: string, more: Partial<ReviewCard> = {}): ReviewCard => ({
  id: personId, personId, kind: 'clue-to-name', ease: 2.5, interval: 1, reps: 1, lapses: 0, dueAt, createdAt: 1, ...more,
})
const pick = (cards: ReviewCard[], ppl = people) => personForToday(ppl, cards, family, ON)?.id

describe('personForToday', () => {
  it('starts with someone you have not met', () => expect(pick([])).toBe('hafsa'))
  it('puts a name that is due first', () => {
    expect(pick([card('omar', '2026-12-24'), card('yusuf', '2026-12-20')])).toBe('yusuf')
  })
  it('never asks about you, your own mother, or someone who has died', () => {
    const only = (id: string, more = {}) => people.filter((p) => p.id === id).map((p) => ({ ...p, ...more }))
    expect(pick([], only('me'))).toBeUndefined()
    expect(pick([], only('rukhsana'))).toBeUndefined()
    expect(pick([], only('sana', { passed: true }))).toBeUndefined()
    expect(pick([], only('sana'))).toBe('sana')
  })
  it('rests when nobody is due', () => {
    expect(pick(people.map((p) => card(p.id, '2027-01-10')))).toBeUndefined()
  })
  it('knows when today is done', () => {
    const at = new Date('2026-12-25T09:00:00').getTime()
    expect(doneToday([card('omar', ON, { lastReviewedAt: at })], ON)).toBe(true)
    expect(doneToday([card('omar', ON, { lastReviewedAt: at })], '2026-12-26')).toBe(false)
    expect(doneToday([card('omar', ON, { lastReviewedAt: at, kind: 'partner-of' })], ON)).toBe(false)
  })
})
