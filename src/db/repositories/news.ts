import type { Reading } from '@/domain/news'
import { cap } from '@/domain/wording'
import type { Household, Person, Relationship } from '@/models'
import { db, type ApneDB } from '../db'
import { createLifeEvent } from './lifeEvents'
import { createPerson, deletePerson, updatePerson } from './people'
import { addRelationship } from './relationships'

/** What a piece of news changed, so it can be taken back. */
export interface Kept {
  /** Someone new this news added. */
  newPersonId?: string
  eventId: string
  relationshipIds: string[]
  before: { people: Person[]; households: Household[]; relationships: Relationship[] }
}

const tables = (d: ApneDB) => [
  d.people, d.relationships, d.households, d.circles, d.lifeEvents,
  d.visits, d.reviewCards, d.photos, d.audio,
]

/** Save what a sentence meant. All of it happens, or none of it. */
export async function keepNews(
  r: Reading,
  today: string,
  database: ApneDB = db,
): Promise<Kept> {
  return database.transaction('rw', tables(database), async () => {
    const kept: Omit<Kept, 'eventId'> = {
      relationshipIds: [],
      before: { people: [], households: [], relationships: [] },
    }
    const patch = async (id: string, change: Partial<Person>) => {
      const person = await database.people.get(id)
      if (!person) throw new Error('That person is no longer in Apne.')
      kept.before.people.push(person)
      await updatePerson(id, change, database)
    }
    const note = `${cap(r.text)}.`
    let about: string[]
    let type: Parameters<typeof createLifeEvent>[0]['type']

    switch (r.kind) {
      case 'baby': {
        const child = await createPerson(
          {
            firstName: r.name,
            gender: r.gender,
            // The news says "a baby", not a birthday. The exact day can come later.
            birth: { kind: 'approx', approxAge: 0, asOf: today },
          },
          database,
        )
        kept.newPersonId = child.id
        for (const parentId of r.parentIds) {
          const rel = await addRelationship(
            { type: 'parent', fromId: parentId, toId: child.id },
            database,
          )
          kept.relationshipIds.push(rel.id)
        }
        const home = await database.households.where('memberIds').equals(r.parentIds[0]).first()
        if (home) {
          kept.before.households.push(home)
          await database.households.update(home.id, { memberIds: [...home.memberIds, child.id] })
        }
        about = [...r.parentIds, child.id]
        type = 'born'
        break
      }
      case 'wed': {
        let partnerId: string
        if ('id' in r.partner) partnerId = r.partner.id
        else {
          const partner = await createPerson(
            { firstName: r.partner.name, lastName: r.partner.lastName },
            database,
          )
          partnerId = kept.newPersonId = partner.id
        }
        // Engaged last year, married now: update the link instead of adding one.
        const existing = await database.relationships
          .where('type')
          .equals('partner')
          .filter(
            (x) =>
              (x.fromId === r.personId && x.toId === partnerId) ||
              (x.toId === r.personId && x.fromId === partnerId),
          )
          .first()
        if (existing) {
          kept.before.relationships.push(existing)
          await database.relationships.update(existing.id, { status: r.status })
        } else {
          const rel = await addRelationship(
            { type: 'partner', fromId: r.personId, toId: partnerId, status: r.status },
            database,
          )
          kept.relationshipIds.push(rel.id)
        }
        about = [r.personId, partnerId]
        type = 'married'
        break
      }
      case 'move':
        for (const id of r.personIds) await patch(id, { city: r.city, area: undefined })
        about = r.personIds
        type = 'moved'
        break
      case 'passed':
        await patch(r.personId, { passed: true })
        about = [r.personId]
        type = 'other'
        break
      case 'note':
        about = r.personIds
        type = r.type
    }

    // No date: Apne knows when you heard it, not when it happened.
    const event = await createLifeEvent({ personIds: about, type, note }, database)
    return { ...kept, eventId: event.id }
  })
}

/** Take a piece of news back, leaving everything as it was. */
export async function undoNews(kept: Kept, database: ApneDB = db): Promise<void> {
  await database.transaction('rw', tables(database), async () => {
    await database.lifeEvents.delete(kept.eventId)
    await database.relationships.bulkDelete(kept.relationshipIds)
    if (kept.newPersonId) await deletePerson(kept.newPersonId, database)
    await database.people.bulkPut(kept.before.people)
    await database.households.bulkPut(kept.before.households)
    await database.relationships.bulkPut(kept.before.relationships)
  })
}
