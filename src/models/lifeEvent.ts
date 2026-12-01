import { z } from 'zod'
import { daySchema, idSchema, timestampSchema } from './common'

export const lifeEventTypeSchema = z.enum([
  'born',
  'married',
  'moved',
  'job',
  'school',
  'other',
])
export type LifeEventType = z.infer<typeof lifeEventTypeSchema>

/**
 * A dated moment in one or more people's lives. Powers each person's timeline
 * and the "what changed since I last met them" view.
 */
export const lifeEventSchema = z.object({
  id: idSchema,
  personIds: z.array(idSchema).min(1),
  type: lifeEventTypeSchema,
  /** Calendar day it happened (optional — some updates have no exact date). */
  date: daySchema.optional(),
  note: z.string().optional(),
  createdAt: timestampSchema,
})
export type LifeEvent = z.infer<typeof lifeEventSchema>

export const lifeEventDraftSchema = lifeEventSchema.omit({
  id: true,
  createdAt: true,
})
export type LifeEventDraft = z.infer<typeof lifeEventDraftSchema>
