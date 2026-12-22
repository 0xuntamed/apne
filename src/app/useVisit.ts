import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { repo } from '@/db'
import { visitHomes } from '@/domain/homes'
import type { Visit } from '@/models'
import { useData } from './dataContext'
import { useToday } from './useToday'

/** One visit by id: undefined while loading, null when it doesn't exist. */
export function useVisit(id: string): Visit | null | undefined {
  const row = useLiveQuery(async () => ({ id, visit: (await repo.visits.getVisit(id)) ?? null }), [id])
  return row?.id === id ? row.visit : undefined
}

/** The people on a visit, home by home. */
export function useVisitHomes(visit: Visit) {
  const data = useData()
  const now = useToday()
  const groups = useMemo(() => visitHomes(visit, data.households, data, now), [visit, data, now])
  return { groups, all: groups.flatMap((g) => g.people.map((p) => p.person)) }
}
