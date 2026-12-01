import type { Gender, PartnerStatus, RelationshipType } from '@/models'

/**
 * Minimal, DB-free inputs for the relationship engine. Real `Person` and
 * `Relationship` rows are structurally compatible, so callers pass them
 * directly — but the engine never imports Dexie or React.
 */
export interface RelPerson {
  id: string
  firstName?: string
  gender?: Gender
}

export interface RelEdge {
  type: RelationshipType
  fromId: string
  toId: string
  status?: PartnerStatus
}

/**
 * One step along a Me -> target path. The path excludes Me, so every hop has a
 * `via`; a Me -> Me query returns an empty path instead.
 */
export interface PathHop {
  /** The person you arrive at. */
  id: string
  /** How you got here from the previous person. */
  via: HopKind
  /** Partner status, when `via === 'partner'`. */
  status?: PartnerStatus
}

export type HopKind = 'parent' | 'child' | 'sibling' | 'partner' | 'friend'

export type Side = 'maternal' | 'paternal' | 'mixed' | 'none' | 'unknown'

export type SiblingKind = 'full' | 'half' | 'step' | 'unknown'

export interface RelationResult {
  /** Warm phrase for the card, already capitalized: "Your cousin's daughter". */
  label: string
  /** Descriptive chain, always available: "Your father's brother's daughter". */
  chain: string
  /** Single machine kinship term when recognized: 'cousin', 'aunt', 'wife'… */
  term?: string
  side: Side
  /** True when the whole connection is by blood (no partner/friend hop). */
  isBlood: boolean
  /** Friend's display name when the relationship is bridged by a friend. */
  throughFriend?: string
  /** Shortest Me -> target hop path (empty when target is Me). */
  path: PathHop[]
}
