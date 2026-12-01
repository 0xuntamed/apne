import type { ReviewGrade } from '@/models'

/**
 * A small SM-2 variant for spaced repetition. Pure and date-free: it takes the
 * current scheduling state and a grade, and returns the next state plus the
 * interval in days. The repository turns `intervalDays` into a due date.
 *
 * Grades: 0 again · 1 hard · 2 good · 3 easy.
 */
export interface Sm2State {
  /** Easiness factor (>= 1.3). */
  ease: number
  /** Current interval in days. */
  interval: number
  /** Consecutive successful reviews. */
  reps: number
  /** Times the card has been forgotten. */
  lapses: number
}

export interface Scheduled extends Sm2State {
  intervalDays: number
}

export const INITIAL_SM2: Sm2State = {
  ease: 2.5,
  interval: 0,
  reps: 0,
  lapses: 0,
}

const MIN_EASE = 1.3
const clampEase = (e: number) => Math.max(MIN_EASE, Math.round(e * 100) / 100)

export function schedule(state: Sm2State, grade: ReviewGrade): Scheduled {
  let { ease, interval, reps, lapses } = state

  if (grade === 0) {
    // Forgotten: reset progress and make it due again right away.
    reps = 0
    lapses += 1
    interval = 0
    ease = clampEase(ease - 0.2)
    return { ease, interval, reps, lapses, intervalDays: 0 }
  }

  if (grade === 1) ease = clampEase(ease - 0.15)
  else if (grade === 3) ease = clampEase(ease + 0.15)

  reps += 1
  if (reps === 1) {
    interval = grade === 3 ? 3 : 1
  } else if (reps === 2) {
    interval = grade === 1 ? 3 : 6
  } else {
    const factor = grade === 1 ? 0.8 : grade === 3 ? 1.3 : 1
    interval = Math.max(1, Math.round(interval * ease * factor))
  }

  return { ease, interval, reps, lapses, intervalDays: interval }
}
