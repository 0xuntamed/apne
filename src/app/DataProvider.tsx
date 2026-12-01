import { createContext, useContext, useMemo, type ReactNode } from 'react'
import Fuse from 'fuse.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import {
  buildRelGraph,
  describeRelation,
  type RelationResult,
  type RelGraph,
} from '@/domain/relationships'
import type { Circle, Household, Person, Relationship } from '@/models'

interface DataValue {
  loading: boolean
  meId?: string
  me?: Person
  people: Person[]
  peopleById: Map<string, Person>
  relationships: Relationship[]
  households: Household[]
  circles: Circle[]
  graph?: RelGraph
  relationOf: (id: string) => RelationResult | undefined
  search: (query: string) => Person[]
  householdsOf: (personId: string) => Household[]
  circlesOf: (personId: string) => Circle[]
}

const DataContext = createContext<DataValue | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const people = useLiveQuery(() => db.people.toArray(), [])
  const relationships = useLiveQuery(() => db.relationships.toArray(), [])
  const households = useLiveQuery(() => db.households.toArray(), [])
  const circles = useLiveQuery(() => db.circles.toArray(), [])

  const value = useMemo<DataValue>(() => {
    const ppl = people ?? []
    const rels = relationships ?? []
    const hh = households ?? []
    const cc = circles ?? []
    const loading =
      people === undefined ||
      relationships === undefined ||
      households === undefined ||
      circles === undefined

    const peopleById = new Map(ppl.map((p) => [p.id, p]))
    const me = ppl.find((p) => p.isMe)
    const meId = me?.id

    const graph = ppl.length ? buildRelGraph(ppl, rels) : undefined
    const relations = new Map<string, RelationResult>()
    if (graph && meId) {
      for (const p of ppl) {
        relations.set(
          p.id,
          describeRelation(graph, meId, p.id, p.relationOverride),
        )
      }
    }

    // Build the fuzzy search index over names + relation + place.
    const docs = ppl.map((p) => {
      const rel = relations.get(p.id)
      const homes = hh.filter((h) => h.memberIds.includes(p.id))
      return {
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName ?? '',
        nickname: p.nickname ?? '',
        addressAs: p.addressAs ?? '',
        city: p.city ?? '',
        relation: [rel?.label, rel?.chain].filter(Boolean).join(' '),
        households: homes.map((h) => h.name).join(' '),
      }
    })
    const fuse = new Fuse(docs, {
      includeScore: true,
      threshold: 0.4,
      ignoreLocation: true,
      keys: [
        { name: 'firstName', weight: 3 },
        { name: 'nickname', weight: 3 },
        { name: 'lastName', weight: 2 },
        { name: 'addressAs', weight: 2 },
        { name: 'relation', weight: 1.5 },
        { name: 'city', weight: 1 },
        { name: 'households', weight: 1 },
      ],
    })

    const search = (query: string): Person[] => {
      const q = query.trim()
      if (!q)
        return [...ppl].sort((a, b) => a.firstName.localeCompare(b.firstName))
      return fuse
        .search(q)
        .map((r) => peopleById.get(r.item.id))
        .filter((p): p is Person => Boolean(p))
    }

    return {
      loading,
      meId,
      me,
      people: ppl,
      peopleById,
      relationships: rels,
      households: hh,
      circles: cc,
      graph,
      relationOf: (id) => relations.get(id),
      search,
      householdsOf: (id) => hh.filter((h) => h.memberIds.includes(id)),
      circlesOf: (id) => cc.filter((c) => c.memberIds.includes(id)),
    }
  }, [people, relationships, households, circles])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within <DataProvider>')
  return ctx
}
