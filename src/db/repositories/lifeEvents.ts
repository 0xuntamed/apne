import { db, type ApneDB } from '../db'
import {
  lifeEventSchema,
  newId,
  now,
  type LifeEvent,
  type LifeEventDraft,
} from '@/models'

export async function createLifeEvent(
  draft: LifeEventDraft,
  database: ApneDB = db,
): Promise<LifeEvent> {
  const ev = lifeEventSchema.parse({ ...draft, id: newId(), createdAt: now() })
  await database.lifeEvents.add(ev)
  return ev
}

export function deleteLifeEvent(
  id: string,
  database: ApneDB = db,
): Promise<void> {
  return database.lifeEvents.delete(id)
}

/** A person's timeline, newest-dated first (undated events sort last). */
export async function timelineFor(
  personId: string,
  database: ApneDB = db,
): Promise<LifeEvent[]> {
  const events = await database.lifeEvents
    .where('personIds')
    .equals(personId)
    .toArray()
  return events.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
}

export function listLifeEvents(database: ApneDB = db): Promise<LifeEvent[]> {
  return database.lifeEvents.toArray()
}
