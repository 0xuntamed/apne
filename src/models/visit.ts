import { z } from 'zod'
import { daySchema, idSchema, timestampSchema } from './common'

/**
 * A planned (or past) visit. Generates the prep sheet. People can be included
 * directly and/or via households.
 */
export const visitSchema = z.object({
  id: idSchema,
  title: z.string().min(1),
  date: daySchema,
  /** Last day of a longer stay. Absent for a single-day visit. */
  endDate: daySchema.optional(),
  place: z.string().optional(),
  householdIds: z.array(idSchema).default([]),
  personIds: z.array(idSchema).default([]),
  notes: z.string().optional(),
  /** Who you marked as seen, saved tap by tap so closing the app loses nothing. */
  seenIds: z.array(idSchema).optional(),
  /** The "last met" days closing this visit replaced ('' for never), so it can be corrected. */
  metBefore: z.record(idSchema, z.string()).optional(),
  /** Set once you have finished the "way home" step. */
  closedAt: timestampSchema.optional(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})
export type Visit = z.infer<typeof visitSchema>

export const visitDraftSchema = visitSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})
export type VisitDraft = z.infer<typeof visitDraftSchema>
