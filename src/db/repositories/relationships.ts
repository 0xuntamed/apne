import { db, type ApneDB } from '../db'
import {
  newId,
  relationshipSchema,
  SYMMETRIC_TYPES,
  type Relationship,
  type RelationshipDraft,
} from '@/models'

/**
 * Put symmetric edges (partner/sibling/friend) into a canonical orientation
 * (fromId <= toId) so we never store the same relationship twice.
 */
export function canonicalize(draft: RelationshipDraft): RelationshipDraft {
  if (SYMMETRIC_TYPES.includes(draft.type) && draft.fromId > draft.toId) {
    return { ...draft, fromId: draft.toId, toId: draft.fromId }
  }
  return draft
}

export async function addRelationship(
  draft: RelationshipDraft,
  database: ApneDB = db,
): Promise<Relationship> {
  const canon = canonicalize(draft)
  if (canon.fromId === canon.toId) {
    throw new Error('A relationship cannot connect a person to themselves')
  }

  // Dedupe: skip if an equivalent edge already exists.
  const existing = await database.relationships
    .where('[fromId+type]')
    .equals([canon.fromId, canon.type])
    .and((r) => r.toId === canon.toId)
    .first()
  if (existing) return existing

  const rel = relationshipSchema.parse({ ...canon, id: newId() })
  await database.relationships.add(rel)
  return rel
}

export function removeRelationship(
  id: string,
  database: ApneDB = db,
): Promise<void> {
  return database.relationships.delete(id)
}

/** Every edge that touches a person, from either end. */
export async function edgesForPerson(
  id: string,
  database: ApneDB = db,
): Promise<Relationship[]> {
  return database.relationships
    .where('fromId')
    .equals(id)
    .or('toId')
    .equals(id)
    .toArray()
}

export function allRelationships(
  database: ApneDB = db,
): Promise<Relationship[]> {
  return database.relationships.toArray()
}
