import { db, type ApneDB } from '../db'
import { stripIdFromVisits } from './shared'
import {
  circleSchema,
  householdSchema,
  newId,
  type Circle,
  type CircleDraft,
  type Household,
  type HouseholdDraft,
} from '@/models'

// --- Households -------------------------------------------------------------

export async function createHousehold(
  draft: HouseholdDraft,
  database: ApneDB = db,
): Promise<Household> {
  const h = householdSchema.parse({ ...draft, id: newId() })
  await database.households.add(h)
  return h
}

export async function updateHousehold(
  id: string,
  patch: Partial<Omit<Household, 'id'>>,
  database: ApneDB = db,
): Promise<Household> {
  const existing = await database.households.get(id)
  if (!existing) throw new Error(`Household ${id} not found`)
  const merged = householdSchema.parse({ ...existing, ...patch, id })
  await database.households.put(merged)
  return merged
}

export async function deleteHousehold(
  id: string,
  database: ApneDB = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [database.households, database.visits],
    async () => {
      await database.households.delete(id)
      await stripIdFromVisits(database, 'householdIds', id)
    },
  )
}

/** Move someone from one home to another. Either side may be empty. */
export async function moveHome(
  personId: string,
  fromId: string | undefined,
  toId: string | undefined,
  database: ApneDB = db,
): Promise<void> {
  if (fromId === toId) return
  await database.transaction('rw', database.households, async () => {
    const from = fromId && (await database.households.get(fromId))
    if (from) {
      await database.households.update(from.id, {
        memberIds: from.memberIds.filter((m) => m !== personId),
      })
    }
    const to = toId && (await database.households.get(toId))
    if (to && !to.memberIds.includes(personId)) {
      await database.households.update(to.id, { memberIds: [...to.memberIds, personId] })
    }
  })
}

export function listHouseholds(database: ApneDB = db): Promise<Household[]> {
  return database.households.toArray()
}

// --- Circles ----------------------------------------------------------------

export async function createCircle(
  draft: CircleDraft,
  database: ApneDB = db,
): Promise<Circle> {
  const c = circleSchema.parse({ ...draft, id: newId() })
  await database.circles.add(c)
  return c
}

export async function updateCircle(
  id: string,
  patch: Partial<Omit<Circle, 'id'>>,
  database: ApneDB = db,
): Promise<Circle> {
  const existing = await database.circles.get(id)
  if (!existing) throw new Error(`Circle ${id} not found`)
  const merged = circleSchema.parse({ ...existing, ...patch, id })
  await database.circles.put(merged)
  return merged
}

export function deleteCircle(id: string, database: ApneDB = db): Promise<void> {
  return database.circles.delete(id)
}

export function listCircles(database: ApneDB = db): Promise<Circle[]> {
  return database.circles.toArray()
}
