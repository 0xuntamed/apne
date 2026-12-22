import { z } from 'zod'
import { daySchema, idSchema, timestampSchema } from './common'

/**
 * Practice card kinds. Each card is anchored to a single "subject" person;
 * the prompt/answer are generated at practice time from live data so they
 * never go stale.
 */
export const cardKindSchema = z.enum([
  'face-to-name', // photo  -> "who is this?"
  'name-to-relation', // name  -> "how are they related to you?"
  'partner-of', // "Who is <name>'s partner/wife/husband?"
  'children-of', // "Name <name>'s children"
  // The only kind the app creates now: who they are -> their name. The kinds
  // above stay valid so older data and backups still load.
  'clue-to-name',
])
export type CardKind = z.infer<typeof cardKindSchema>

/** SM-2 grades: 0 again, 1 hard, 2 good, 3 easy. */
export const reviewGradeSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
])
export type ReviewGrade = z.infer<typeof reviewGradeSchema>

export const reviewCardSchema = z.object({
  id: idSchema,
  personId: idSchema,
  kind: cardKindSchema,
  /** SM-2 easiness factor. */
  ease: z.number().min(1.3).default(2.5),
  /** Current interval in days. */
  interval: z.number().int().nonnegative().default(0),
  /** Consecutive successful reviews. */
  reps: z.number().int().nonnegative().default(0),
  lapses: z.number().int().nonnegative().default(0),
  /** Calendar day the card is next due. */
  dueAt: daySchema,
  lastResult: reviewGradeSchema.optional(),
  lastReviewedAt: timestampSchema.optional(),
  createdAt: timestampSchema,
})
export type ReviewCard = z.infer<typeof reviewCardSchema>
