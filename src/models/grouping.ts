import { z } from 'zod'
import { idSchema } from './common'

/** People who live together, with a place. */
export const householdSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  city: z.string().optional(),
  area: z.string().optional(),
  memberIds: z.array(idSchema).default([]),
})
export type Household = z.infer<typeof householdSchema>

export const householdDraftSchema = householdSchema.omit({ id: true })
export type HouseholdDraft = z.infer<typeof householdDraftSchema>

/** A named group: "College friends", "Dad's side", "Office". */
export const circleSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  note: z.string().optional(),
  memberIds: z.array(idSchema).default([]),
})
export type Circle = z.infer<typeof circleSchema>

export const circleDraftSchema = circleSchema.omit({ id: true })
export type CircleDraft = z.infer<typeof circleDraftSchema>
