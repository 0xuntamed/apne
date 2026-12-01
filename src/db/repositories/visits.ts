import { db, type ApneDB } from '../db'
import {
  newId,
  now,
  visitSchema,
  type Visit,
  type VisitDraft,
} from '@/models'

export async function createVisit(
  draft: VisitDraft,
  database: ApneDB = db,
): Promise<Visit> {
  const ts = now()
  const visit = visitSchema.parse({
    ...draft,
    id: newId(),
    createdAt: ts,
    updatedAt: ts,
  })
  await database.visits.add(visit)
  return visit
}

export async function updateVisit(
  id: string,
  patch: Partial<Omit<Visit, 'id' | 'createdAt'>>,
  database: ApneDB = db,
): Promise<Visit> {
  const existing = await database.visits.get(id)
  if (!existing) throw new Error(`Visit ${id} not found`)
  const merged = visitSchema.parse({
    ...existing,
    ...patch,
    id,
    createdAt: existing.createdAt,
    updatedAt: now(),
  })
  await database.visits.put(merged)
  return merged
}

export function deleteVisit(id: string, database: ApneDB = db): Promise<void> {
  return database.visits.delete(id)
}

export function getVisit(
  id: string,
  database: ApneDB = db,
): Promise<Visit | undefined> {
  return database.visits.get(id)
}

/** Visits sorted by date ascending. */
export function listVisits(database: ApneDB = db): Promise<Visit[]> {
  return database.visits.orderBy('date').toArray()
}
