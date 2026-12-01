import { z } from 'zod'
import { daySchema, idSchema } from './common'

/**
 * Relationships are stored as a small set of edges. We keep the minimum and
 * DERIVE everything else (siblings from shared parents, cousins/in-laws from
 * paths) in the relationship engine.
 *
 * Directionality:
 * - `parent`: directed. fromId is the parent, toId is the child.
 * - `partner` / `sibling` / `friend`: symmetric. We store a canonical order
 *   (fromId <= toId) so an edge is never duplicated, but the engine treats
 *   these as undirected.
 */
export const relationshipTypeSchema = z.enum([
  'parent',
  'partner',
  'sibling',
  'friend',
])
export type RelationshipType = z.infer<typeof relationshipTypeSchema>

/** Only meaningful for `partner` edges. */
export const partnerStatusSchema = z.enum([
  'married',
  'engaged',
  'partner',
  'separated',
])
export type PartnerStatus = z.infer<typeof partnerStatusSchema>

export const relationshipSchema = z.object({
  id: idSchema,
  type: relationshipTypeSchema,
  fromId: idSchema,
  toId: idSchema,
  /** Partner status; ignored for other edge types. */
  status: partnerStatusSchema.optional(),
  since: daySchema.optional(),
  until: daySchema.optional(),
})
export type Relationship = z.infer<typeof relationshipSchema>

export const relationshipDraftSchema = relationshipSchema.omit({ id: true })
export type RelationshipDraft = z.infer<typeof relationshipDraftSchema>

/** Symmetric edge types whose endpoints we store in canonical order. */
export const SYMMETRIC_TYPES: readonly RelationshipType[] = [
  'partner',
  'sibling',
  'friend',
]
