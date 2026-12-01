import { addDays } from '@/lib/date'
import { schedule, type Sm2State } from '@/domain/srs'
import type { CardSpec } from '@/domain/practice'
import {
  newId,
  now,
  reviewCardSchema,
  type ReviewCard,
  type ReviewGrade,
} from '@/models'
import { db, type ApneDB } from '../db'

const key = (personId: string, kind: string) => `${personId}|${kind}`

/**
 * Reconcile the stored cards with what the current data needs: create missing
 * cards (due immediately), and remove cards whose person/relationship is gone.
 */
export async function ensureCards(
  specs: CardSpec[],
  todayDay: string,
  database: ApneDB = db,
): Promise<void> {
  const existing = await database.reviewCards.toArray()
  const existingByKey = new Map(existing.map((c) => [key(c.personId, c.kind), c]))
  const neededKeys = new Set(specs.map((s) => key(s.personId, s.kind)))

  const toAdd: ReviewCard[] = []
  for (const spec of specs) {
    if (existingByKey.has(key(spec.personId, spec.kind))) continue
    toAdd.push(
      reviewCardSchema.parse({
        id: newId(),
        personId: spec.personId,
        kind: spec.kind,
        ease: 2.5,
        interval: 0,
        reps: 0,
        lapses: 0,
        dueAt: todayDay,
        createdAt: now(),
      }),
    )
  }

  const toRemove = existing
    .filter((c) => !neededKeys.has(key(c.personId, c.kind)))
    .map((c) => c.id)

  if (toAdd.length) await database.reviewCards.bulkAdd(toAdd)
  if (toRemove.length) await database.reviewCards.bulkDelete(toRemove)
}

export function dueCards(
  todayDay: string,
  database: ApneDB = db,
): Promise<ReviewCard[]> {
  return database.reviewCards.where('dueAt').belowOrEqual(todayDay).toArray()
}

export function countDue(
  todayDay: string,
  database: ApneDB = db,
): Promise<number> {
  return database.reviewCards.where('dueAt').belowOrEqual(todayDay).count()
}

export function allCards(database: ApneDB = db): Promise<ReviewCard[]> {
  return database.reviewCards.toArray()
}

/** Grade a card and reschedule it. */
export async function applyReview(
  cardId: string,
  grade: ReviewGrade,
  todayDay: string,
  database: ApneDB = db,
): Promise<void> {
  const card = await database.reviewCards.get(cardId)
  if (!card) return
  const state: Sm2State = {
    ease: card.ease,
    interval: card.interval,
    reps: card.reps,
    lapses: card.lapses,
  }
  const next = schedule(state, grade)
  await database.reviewCards.update(cardId, {
    ease: next.ease,
    interval: next.interval,
    reps: next.reps,
    lapses: next.lapses,
    dueAt: next.intervalDays <= 0 ? todayDay : addDays(todayDay, next.intervalDays),
    lastResult: grade,
    lastReviewedAt: now(),
  })
}
