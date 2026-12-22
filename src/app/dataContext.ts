import { createContext, useContext } from 'react'
import type { RelGraph, RelationResult } from '@/domain/relationships'
import type { Circle, Household, Person, Relationship } from '@/models'

export interface DataValue {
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

export const DataContext = createContext<DataValue | null>(null)

export function useData(): DataValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within <DataProvider>')
  return ctx
}
