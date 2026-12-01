import { describe, expect, it } from 'vitest'
import type { Household, LifeEvent, Person, Visit } from '@/models'
import type { RelationResult } from './relationships'
import { buildPrepSheet } from './visitPrep'

const person = (id: string, over: Partial<Person> = {}): Person => ({
  id,
  firstName: id,
  photoIds: [],
  isMe: false,
  createdAt: 1,
  updatedAt: 1,
  ...over,
})

const relationOf = (id: string): RelationResult => ({
  label: `rel-${id}`,
  chain: '',
  side: 'none',
  isBlood: true,
  path: [],
})

describe('buildPrepSheet', () => {
  const me = person('me', { isMe: true })
  const a = person('a', { lastMetAt: '2024-12-20' })
  const b = person('b') // never met
  const c = person('c', { lastMetAt: '2024-12-20' })
  const household: Household = {
    id: 'h1',
    name: 'The house',
    memberIds: ['a', 'b', 'me'],
  }
  const events: LifeEvent[] = [
    { id: 'e1', personIds: ['b'], type: 'born', date: '2026-10-01', createdAt: 1 },
  ]
  const visit: Visit = {
    id: 'v1',
    title: 'Trip',
    date: '2026-12-01',
    householdIds: ['h1'],
    personIds: ['c'],
    createdAt: 1,
    updatedAt: 1,
  }

  const sheet = buildPrepSheet(visit, {
    people: [me, a, b, c],
    households: [household],
    lifeEvents: events,
    relationOf,
    today: '2026-11-26',
  })

  it('groups household members and loose attendees separately', () => {
    expect(sheet.groups).toHaveLength(2)
    expect(sheet.groups[0].title).toBe('The house')
    expect(sheet.groups[0].entries.map((e) => e.person.id)).toEqual(['a', 'b'])
    expect(sheet.groups[1].title).toBe('Also visiting')
    expect(sheet.groups[1].entries.map((e) => e.person.id)).toEqual(['c'])
  })

  it('excludes "me" from the attendees', () => {
    const ids = sheet.groups.flatMap((g) => g.entries.map((e) => e.person.id))
    expect(ids).not.toContain('me')
    expect(sheet.attendeeCount).toBe(3)
  })

  it('flags never-met people and surfaces their updates', () => {
    const entryB = sheet.groups[0].entries.find((e) => e.person.id === 'b')!
    expect(entryB.neverMet).toBe(true)
    expect(entryB.updates).toHaveLength(1)
    expect(sheet.neverMetCount).toBe(1)
  })

  it('flags people added since the previous visit', () => {
    const recent = buildPrepSheet(visit, {
      people: [me, a, b, c],
      households: [household],
      lifeEvents: events,
      relationOf,
      today: '2026-11-26',
      prevVisitDate: '2024-12-20',
    })
    // createdAt (1ms) is well before the prev visit, so nobody is "new".
    const anyNew = recent.groups
      .flatMap((g) => g.entries)
      .some((e) => e.newSinceLastVisit)
    expect(anyNew).toBe(false)

    const freshB = person('b', { createdAt: Date.parse('2026-01-01') })
    const sheet2 = buildPrepSheet(visit, {
      people: [me, a, freshB, c],
      households: [household],
      lifeEvents: events,
      relationOf,
      today: '2026-11-26',
      prevVisitDate: '2024-12-20',
    })
    const e = sheet2.groups[0].entries.find((x) => x.person.id === 'b')!
    expect(e.newSinceLastVisit).toBe(true)
  })
})
