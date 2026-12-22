import { addDays } from '@/lib/date'
import { INITIAL_SM2, schedule } from '@/domain/srs'
import {
  newId,
  now,
  reviewCardSchema,
  type ReviewCard,
  type ReviewGrade,
} from '@/models'
import { db, type ApneDB } from '../db'

export function allCards(database: ApneDB = db): Promise<ReviewCard[]> {
  return database.reviewCards.toArray()
}

/**
 * Record whether you knew someone's name today, and quietly decide when to ask
 * again. The card is created the first time someone comes up.
 */
export async function answer(
  personId: string,
  knew: boolean,
  todayDay: string,
  database: ApneDB = db,
): Promise<void> {
  const grade: ReviewGrade = knew ? 2 : 0
  await database.transaction('rw', database.reviewCards, async () => {
    const card = await database.reviewCards
      .where('[personId+kind]')
      .equals([personId, 'clue-to-name'])
      .first()
    const { intervalDays, ...state } = schedule(card ?? INITIAL_SM2, grade)
    await database.reviewCards.put(
      reviewCardSchema.parse({
        id: card?.id ?? newId(),
        personId,
        kind: 'clue-to-name',
        createdAt: card?.createdAt ?? now(),
        ease: state.ease,
        interval: state.interval,
        reps: state.reps,
        lapses: state.lapses,
        // A missed name comes back tomorrow, not again today.
        dueAt: addDays(todayDay, Math.max(1, intervalDays)),
        lastResult: grade,
        lastReviewedAt: now(),
      }),
    )
  })
}
