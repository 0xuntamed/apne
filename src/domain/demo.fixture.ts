import type { Gender, Household, Person, Relationship } from '@/models'
import { buildRelGraph, describeRelation } from './relationships'
import type { Family } from './wording'

/** A small family for tests: ids are the lower-case first names. */
export function testFamily() {
  const person = (firstName: string, gender?: Gender, more: Partial<Person> = {}): Person => ({
    id: firstName.toLowerCase(),
    firstName,
    gender,
    photoIds: [],
    isMe: false,
    createdAt: 1,
    updatedAt: 1,
    lastMetAt: '2024-12-20',
    ...more,
  })
  const born = (date: string) => ({ birth: { kind: 'date' as const, date } })
  const people = [
    person('Me', undefined, { isMe: true, lastMetAt: undefined }),
    person('Rukhsana', 'female'),
    person('Karim', 'male'),
    person('Shaheen', 'female', { addressAs: 'Khala' }),
    person('Javed', 'male', { addressAs: 'Khalu' }),
    person('Omar', 'male', { birth: { kind: 'year', year: 1999 } }),
    person('Sana', 'female', born('1995-10-12')),
    person('Yusuf', 'male'),
    person('Alia', 'female', born('2021-05-20')),
    person('Rayan', 'male', { ...born('2026-10-05'), lastMetAt: undefined }),
    person('Ali', 'male', { city: 'London' }),
    person('Hafsa', 'female', { lastMetAt: undefined }),
  ]
  let n = 0
  const rel = (
    type: Relationship['type'], fromId: string, toId: string, status?: Relationship['status'],
  ): Relationship => ({ id: `r${n++}`, type, fromId, toId, status })
  const relationships = [
    rel('parent', 'karim', 'rukhsana'),
    rel('parent', 'karim', 'shaheen'),
    rel('parent', 'rukhsana', 'me'),
    rel('partner', 'shaheen', 'javed', 'married'),
    ...['omar', 'sana'].flatMap((c) => [rel('parent', 'shaheen', c), rel('parent', 'javed', c)]),
    rel('partner', 'sana', 'yusuf', 'married'),
    ...['alia', 'rayan'].flatMap((c) => [rel('parent', 'sana', c), rel('parent', 'yusuf', c)]),
    rel('friend', 'me', 'ali'),
    rel('partner', 'ali', 'hafsa', 'married'),
  ]
  const households: Household[] = [
    { id: 'khala', name: 'Khala’s house', memberIds: ['omar', 'shaheen', 'javed'] },
    { id: 'sana', name: 'Sana’s home', memberIds: ['rayan', 'yusuf', 'alia', 'sana'] },
  ]
  return { people, relationships, households, family: familyOf(people, relationships) }
}

export function familyOf(people: Person[], relationships: Relationship[]): Family {
  const graph = buildRelGraph(people, relationships)
  return {
    meId: 'me',
    graph,
    peopleById: new Map(people.map((p) => [p.id, p])),
    relationOf: (id) => describeRelation(graph, 'me', id),
  }
}
