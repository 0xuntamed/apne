import { db, type ApneDB } from '../db'
import { getMeId } from '../meta'
import {
  newId,
  now,
  personSchema,
  type Person,
  type PersonDraft,
} from '@/models'

export async function createPerson(
  draft: PersonDraft,
  database: ApneDB = db,
): Promise<Person> {
  const ts = now()
  const person = personSchema.parse({
    ...draft,
    id: newId(),
    createdAt: ts,
    updatedAt: ts,
  })
  await database.people.add(person)
  return person
}

export async function updatePerson(
  id: string,
  patch: Partial<Omit<Person, 'id' | 'createdAt'>>,
  database: ApneDB = db,
): Promise<Person> {
  const existing = await database.people.get(id)
  if (!existing) throw new Error(`Person ${id} not found`)
  const merged = personSchema.parse({
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: now(),
  })
  await database.people.put(merged)
  return merged
}

/**
 * Delete a person and tidy up references: remove every edge touching them and
 * drop them from household / circle membership lists.
 */
export async function deletePerson(
  id: string,
  database: ApneDB = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.people,
      database.relationships,
      database.households,
      database.circles,
      database.lifeEvents,
    ],
    async () => {
      await database.people.delete(id)

      const edges = await database.relationships
        .where('fromId')
        .equals(id)
        .or('toId')
        .equals(id)
        .toArray()
      await database.relationships.bulkDelete(edges.map((e) => e.id))

      const households = await database.households
        .where('memberIds')
        .equals(id)
        .toArray()
      for (const h of households) {
        await database.households.update(h.id, {
          memberIds: h.memberIds.filter((m) => m !== id),
        })
      }

      const circles = await database.circles
        .where('memberIds')
        .equals(id)
        .toArray()
      for (const c of circles) {
        await database.circles.update(c.id, {
          memberIds: c.memberIds.filter((m) => m !== id),
        })
      }

      const events = await database.lifeEvents
        .where('personIds')
        .equals(id)
        .toArray()
      for (const ev of events) {
        const personIds = ev.personIds.filter((p) => p !== id)
        if (personIds.length === 0) await database.lifeEvents.delete(ev.id)
        else await database.lifeEvents.update(ev.id, { personIds })
      }
    },
  )
}

export function getPerson(
  id: string,
  database: ApneDB = db,
): Promise<Person | undefined> {
  return database.people.get(id)
}

export function listPeople(database: ApneDB = db): Promise<Person[]> {
  return database.people.toArray()
}

export async function getMe(database: ApneDB = db): Promise<Person | undefined> {
  const meId = await getMeId(database)
  if (meId) {
    const me = await database.people.get(meId)
    if (me) return me
  }
  // Fallback: scan for the flag (e.g. right after an import before meta is set).
  return database.people.filter((p) => p.isMe).first()
}
