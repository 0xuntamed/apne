import { db, type ApneDB } from '../db'
import { getMeId, setMeId } from '../meta'
import { addRelationship } from './relationships'
import { stripIdFromVisits, stripMemberFromGroups } from './shared'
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
 * Delete a person and tidy up references: remove every edge touching them,
 * delete their media blobs and review cards, and drop them from household /
 * circle / life event / visit membership lists.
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
      database.visits,
      database.reviewCards,
      database.photos,
      database.audio,
    ],
    async () => {
      const person = await database.people.get(id)
      await database.people.delete(id)

      if (person?.photoIds.length) {
        await database.photos.bulkDelete(person.photoIds)
      }
      if (person?.audioId) {
        await database.audio.delete(person.audioId)
      }

      const edges = await database.relationships
        .where('fromId')
        .equals(id)
        .or('toId')
        .equals(id)
        .toArray()
      await database.relationships.bulkDelete(edges.map((e) => e.id))

      await stripMemberFromGroups(database.households, id)
      await stripMemberFromGroups(database.circles, id)

      const events = await database.lifeEvents
        .where('personIds')
        .equals(id)
        .toArray()
      for (const ev of events) {
        const personIds = ev.personIds.filter((p) => p !== id)
        if (personIds.length === 0) await database.lifeEvents.delete(ev.id)
        else await database.lifeEvents.update(ev.id, { personIds })
      }

      const cards = await database.reviewCards
        .where('personId')
        .equals(id)
        .toArray()
      if (cards.length) {
        await database.reviewCards.bulkDelete(cards.map((c) => c.id))
      }

      await stripIdFromVisits(database, 'personIds', id)
    },
  )
}

/** Add someone together with their family links: all of it, or none of it. */
export async function createLinkedPerson(
  draft: PersonDraft,
  links: ((newId: string) => Parameters<typeof addRelationship>[0])[],
  database: ApneDB = db,
): Promise<Person> {
  return database.transaction('rw', [database.people, database.relationships], async () => {
    const person = await createPerson(draft, database)
    for (const link of links) await addRelationship(link(person.id), database)
    return person
  })
}

/** Set up an empty Apne with just you in it. Every relation is worked out from here. */
export async function createMe(name: string, database: ApneDB = db): Promise<Person> {
  return database.transaction('rw', [database.people, database.meta], async () => {
    const me = await createPerson({ firstName: name.trim() || 'You', isMe: true }, database)
    await setMeId(me.id, database)
    return me
  })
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
