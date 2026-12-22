import { describe, expect, it } from 'vitest'
import type { LifeEvent } from '@/models'
import { familyOf, testFamily } from './demo.fixture'
import { arrange, isOwnBirth, newsSince, visitHomes } from './homes'

const ON = '2026-12-25'
const { people, relationships, households, family } = testFamily()
const list = (ids: string[], f = family) => arrange(ids, f, ON).map((x) => [x.person.id, x.near])

describe('arrange', () => {
  it('leads with the person closest to you, then partner, then children by age', () => {
    expect(list(households[1].memberIds)).toEqual([
      ['sana', 'Your cousin, Shaheen and Javed’s daughter'],
      ['yusuf', 'Her husband'],
      ['alia', 'Their daughter'],
      ['rayan', 'Their baby boy'],
    ])
  })
  it('says a name instead of "their" once another couple comes between', () => {
    const near = Object.fromEntries(list(['shaheen', 'javed', 'sana', 'yusuf', 'alia', 'omar']))
    expect(near.sana).toBe('Their daughter')
    expect(near.alia).toBe('Their daughter')
    expect(near.omar).toBe('Your cousin, Shaheen and Javed’s son')
  })
  it('keeps your own parents yours', () => {
    expect(list(['rukhsana', 'me'])).toEqual([['rukhsana', 'Your mother']])
  })
})

describe('visitHomes', () => {
  const visit = { householdIds: ['khala', 'sana'], personIds: ['ali'] }
  it('groups by home, then everyone else', () => {
    const g = visitHomes(visit, households, family, ON)
    expect(g.map((x) => [x.title, x.people.length])).toEqual([
      ['Khala’s house', 3], ['Sana’s home', 4], ['Also there', 1],
    ])
  })
  it('lists each person once', () => {
    const twice = [...households, { id: 'x', name: 'Again', memberIds: ['sana'] }]
    const g = visitHomes({ householdIds: ['sana', 'x'], personIds: ['sana'] }, twice, family, ON)
    expect(g).toHaveLength(1)
  })
  it('includes a new wife who has no home yet, and leaves out anyone who has died', () => {
    const hira = { ...people[1], id: 'hira', firstName: 'Hira', lastMetAt: undefined }
    const f = familyOf(
      [...people.map((x) => (x.id === 'javed' ? { ...x, passed: true } : x)), hira],
      [...relationships, { id: 'n', type: 'partner', fromId: 'hira', toId: 'omar', status: 'married' }],
    )
    const g = visitHomes({ householdIds: ['khala'], personIds: [] }, households, f, ON)
    expect(g[0].people.map((x) => [x.person.id, x.near])).toEqual([
      ['shaheen', 'Your mother’s sister'],
      ['omar', 'Your cousin, Shaheen and Javed’s son'],
      ['hira', 'His wife'],
    ])
  })
})

describe('newsSince', () => {
  const ev = (id: string, more: Partial<LifeEvent>): LifeEvent => ({
    id, personIds: ['sana'], type: 'other', createdAt: Date.parse('2026-03-01T12:00:00'), ...more,
  })
  const sana = family.peopleById.get('sana')!
  it('keeps what is new, counting undated news from the day you wrote it', () => {
    const events = [
      ev('old', { date: '2019-10-02' }),
      ev('new', { date: '2025-02-01' }),
      ev('undated', {}),
      ev('told-there', { createdAt: Date.parse('2024-12-20T18:00:00') }),
    ]
    expect(newsSince(sana, events, family.graph).map((e) => e.id).sort()).toEqual(['new', 'undated'])
  })
  it('hides a baby’s own birth but shows it to the parents', () => {
    const birth = ev('b', { type: 'born', personIds: ['sana', 'rayan'] })
    expect(isOwnBirth(family.peopleById.get('rayan')!, birth, family.graph)).toBe(true)
    expect(isOwnBirth(sana, birth, family.graph)).toBe(false)
  })
})
