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

/** Mark someone as seen, or not. Saved on every tap. */
export async function setSeen(
  id: string,
  personIds: string[],
  database: ApneDB = db,
): Promise<void> {
  await database.visits.update(id, { seenIds: [...new Set(personIds)], updatedAt: now() })
}

/**
 * Finish a visit: everyone you saw gets a new "last met" day. That day is the
 * last day of the visit, or today if you left early, and it never moves back.
 * Closing again after a correction puts back the day of anyone you unmarked.
 */
export async function closeVisit(
  id: string,
  todayDay: string,
  database: ApneDB = db,
): Promise<void> {
  await database.transaction('rw', [database.visits, database.people], async () => {
    const visit = await database.visits.get(id)
    if (!visit) throw new Error(`Visit ${id} not found`)
    const end = visit.endDate ?? visit.date
    const met = todayDay < end ? todayDay : end
    const seen = visit.seenIds ?? []
    const metBefore = { ...visit.metBefore }

    for (const [personId, before] of Object.entries(metBefore)) {
      if (seen.includes(personId)) continue
      delete metBefore[personId]
      const person = await database.people.get(personId)
      // A later meeting stands: only undo a day this visit could have set.
      if (!person?.lastMetAt || person.lastMetAt < visit.date || person.lastMetAt > end) continue
      await database.people.put({ ...person, lastMetAt: before || undefined, updatedAt: now() })
    }
    for (const personId of seen) {
      const person = await database.people.get(personId)
      if (!person || (person.lastMetAt && person.lastMetAt >= met)) continue
      metBefore[personId] ??= person.lastMetAt ?? ''
      await database.people.update(personId, { lastMetAt: met, updatedAt: now() })
    }
    await database.visits.update(id, { metBefore, closedAt: now(), updatedAt: now() })
  })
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
