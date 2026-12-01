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
  place: z.string().optional(),
  householdIds: z.array(idSchema).default([]),
  personIds: z.array(idSchema).default([]),
  notes: z.string().optional(),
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
