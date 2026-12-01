import { describe, expect, it } from 'vitest'
import type { Person } from '@/models'
import { buildRelGraph } from './relationships'
import { derivePrompt, neededCards, type CardSpec } from './practice'

const P = (id: string, over: Partial<Person> = {}): Person => ({
  id,
  firstName: id[0].toUpperCase() + id.slice(1),
  photoIds: [],
  isMe: false,
  createdAt: 1,
  updatedAt: 1,
  ...over,
})

const people = [
  P('me', { isMe: true }),
  P('gpa', { gender: 'male' }),
  P('dad', { gender: 'male' }),
  P('uncle', { gender: 'male' }),
  P('imran', { gender: 'male' }),
  P('mariam', { gender: 'female' }),
  P('zoya', { gender: 'female' }),
]
const graph = buildRelGraph(people, [
  { type: 'parent', fromId: 'gpa', toId: 'dad' },
  { type: 'parent', fromId: 'gpa', toId: 'uncle' }, // dad & uncle are siblings
  { type: 'parent', fromId: 'dad', toId: 'me' },
  { type: 'parent', fromId: 'uncle', toId: 'imran' },
  { type: 'partner', fromId: 'imran', toId: 'mariam', status: 'married' },
  { type: 'parent', fromId: 'imran', toId: 'zoya' },
  { type: 'parent', fromId: 'mariam', toId: 'zoya' },
])
const peopleById = new Map(people.map((p) => [p.id, p]))
const deps = { graph, peopleById, meId: 'me' }

describe('neededCards', () => {
  const specs = neededCards(people, graph, 'me')
  const has = (personId: string, kind: CardSpec['kind']) =>
    specs.some((s) => s.personId === personId && s.kind === kind)

  it('never makes cards for me', () => {
    expect(specs.some((s) => s.personId === 'me')).toBe(false)
  })
  it('makes a relation card for everyone else', () => {
    expect(has('imran', 'name-to-relation')).toBe(true)
  })
  it('makes partner and children cards only where they apply', () => {
    expect(has('imran', 'partner-of')).toBe(true)
    expect(has('imran', 'children-of')).toBe(true)
    expect(has('zoya', 'partner-of')).toBe(false)
    expect(has('zoya', 'children-of')).toBe(false)
  })
})

describe('derivePrompt', () => {
  it('asks a relation question', () => {
    const p = derivePrompt({ personId: 'imran', kind: 'name-to-relation' }, deps)!
    expect(p.question).toContain('Imran')
    expect(p.answer).toBe('Your cousin')
  })
  it('asks who a partner is, with the right word', () => {
    const p = derivePrompt({ personId: 'imran', kind: 'partner-of' }, deps)!
    expect(p.question).toBe('Who is Imran’s wife?')
    expect(p.answer).toBe('Mariam')
  })
  it('asks to name children', () => {
    const p = derivePrompt({ personId: 'imran', kind: 'children-of' }, deps)!
    expect(p.question).toBe('Name Imran’s child')
    expect(p.answer).toBe('Zoya')
  })
})
