import { describe, expect, it } from 'vitest'
import type { Person } from '@/models'
import { buildRelGraph } from './relationships'
import { buildFamilyTree, countTree } from './familyTree'

const P = (id: string): Person => ({
  id,
  firstName: id,
  photoIds: [],
  isMe: false,
  createdAt: 1,
  updatedAt: 1,
})

const people = ['dad', 'mom', 'me', 'bro', 'spouse', 'kid'].map(P)
const peopleById = new Map(people.map((p) => [p.id, p]))
const graph = buildRelGraph(people, [
  { type: 'parent', fromId: 'dad', toId: 'me' },
  { type: 'parent', fromId: 'mom', toId: 'me' },
  { type: 'parent', fromId: 'dad', toId: 'bro' },
  { type: 'parent', fromId: 'mom', toId: 'bro' },
  { type: 'partner', fromId: 'dad', toId: 'mom', status: 'married' },
  { type: 'partner', fromId: 'me', toId: 'spouse', status: 'married' },
  { type: 'parent', fromId: 'me', toId: 'kid' },
  { type: 'parent', fromId: 'spouse', toId: 'kid' },
])

describe('buildFamilyTree', () => {
  const tree = buildFamilyTree('me', graph, peopleById)!

  it('roots at a parent with the other parent as partner', () => {
    expect(['dad', 'mom']).toContain(tree.person.id)
    expect(tree.partners.map((p) => p.id)).toContain(
      tree.person.id === 'dad' ? 'mom' : 'dad',
    )
  })

  it('places the focus and siblings as children of the root couple', () => {
    const kids = tree.children.map((c) => c.person.id).sort()
    expect(kids).toEqual(['bro', 'me'])
  })

  it('carries a partner and descends to children on the focus node', () => {
    const meNode = tree.children.find((c) => c.person.id === 'me')!
    expect(meNode.partners.map((p) => p.id)).toEqual(['spouse'])
    expect(meNode.children.map((c) => c.person.id)).toEqual(['kid'])
  })

  it('never shows a person twice', () => {
    expect(countTree(tree)).toBe(6)
  })

  it('returns null for an unknown focus', () => {
    expect(buildFamilyTree('nobody', graph, peopleById)).toBeNull()
  })
})
