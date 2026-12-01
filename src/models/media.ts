import { z } from 'zod'
import { idSchema, timestampSchema } from './common'

/**
 * Binary records. Blobs live in their own Dexie tables, referenced by id from
 * Person (photoIds, audioId). Keeping them separate keeps person rows small
 * and lets us lazily load images.
 */
export const photoSchema = z.object({
  id: idSchema,
  blob: z.instanceof(Blob),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  createdAt: timestampSchema,
})
export type Photo = z.infer<typeof photoSchema>

export const audioSchema = z.object({
  id: idSchema,
  blob: z.instanceof(Blob),
  mime: z.string(),
  durationMs: z.number().nonnegative().optional(),
  createdAt: timestampSchema,
})
export type Audio = z.infer<typeof audioSchema>
