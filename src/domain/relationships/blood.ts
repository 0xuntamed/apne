import type { Gender } from '@/models'
import { RelGraph } from './graph'
import type { Side } from './types'
import {
  ancestorTerm,
  auntUncleTerm,
  descendantTerm,
  nieceNephewTerm,
  ordinal,
  siblingTerm,
} from './kinship'

export interface BloodRelation {
  /** distance Me -> lowest common ancestor */
  dm: number
  /** distance target -> lowest common ancestor */
  dt: number
  lca: string
  side: Side
}

/** Lowest-common-ancestor classification, or null if not blood-related. */
export function classifyBlood(
  graph: RelGraph,
  meId: string,
  targetId: string,
): BloodRelation | null {
  const meAnc = graph.ancestorMap(meId)
  const tgAnc = graph.ancestorMap(targetId)

  let best:
    | { lca: string; dm: number; dt: number; sum: number }
    | undefined

  for (const [anc, info] of meAnc) {
    const t = tgAnc.get(anc)
    if (!t) continue
    const sum = info.depth + t.depth
    const better =
      !best ||
      sum < best.sum ||
      (sum === best.sum &&
        Math.max(info.depth, t.depth) < Math.max(best.dm, best.dt))
    if (better) best = { lca: anc, dm: info.depth, dt: t.depth, sum }
  }

  if (!best) return null

  // Side only applies once you go up at least to a grandparent (dm >= 2);
  // direct parents/siblings/children belong to "your" line (none). Half-sibling
  // side is decided by the caller from the single shared parent.
  let side: Side = 'none'
  if (best.dm >= 2) {
    const firstParent = meAnc.get(best.lca)?.firstParentId
    side = sideFromParent(graph, firstParent)
  }

  return { dm: best.dm, dt: best.dt, lca: best.lca, side }
}

export function sideFromParent(
  graph: RelGraph,
  parentId: string | null | undefined,
): Side {
  if (!parentId) return 'unknown'
  const g = graph.person(parentId)?.gender
  return g === 'male' ? 'paternal' : g === 'female' ? 'maternal' : 'unknown'
}

/**
 * Warm phrase (no leading "your", not capitalized) plus a coarse machine term,
 * from the two LCA distances and the target's gender.
 */
export function bloodTerm(
  dm: number,
  dt: number,
  g?: Gender,
  side?: Side,
): { phrase: string; term: string } {
  if (dm === 0 && dt === 0) return { phrase: 'yourself', term: 'self' }

  // Descendant of me.
  if (dm === 0) {
    return {
      phrase: descendantTerm(dt, g),
      term: dt === 1 ? 'child' : 'grandchild',
    }
  }
  // Ancestor of me.
  if (dt === 0) {
    return {
      phrase: ancestorTerm(dm, g),
      term: dm === 1 ? 'parent' : 'grandparent',
    }
  }
  // Sibling (full/half nuance applied by the caller).
  if (dm === 1 && dt === 1) {
    return { phrase: siblingTerm(g), term: 'sibling' }
  }
  // My sibling's descendant: niece/nephew, grand-niece/nephew…
  if (dm === 1 && dt >= 2) {
    return {
      phrase: nieceNephewTerm(dt, g),
      term: dt === 2 ? 'niece-nephew' : 'grand-niece-nephew',
    }
  }
  // My ancestor's other child line: aunt/uncle, great-aunt/uncle…
  if (dt === 1 && dm >= 2) {
    return {
      phrase: auntUncleTerm(dm, g),
      term: dm === 2 ? 'aunt-uncle' : 'grand-aunt-uncle',
    }
  }
  // Cousins.
  const degree = Math.min(dm, dt) - 1
  const removed = Math.abs(dm - dt)
  return {
    phrase: cousinPhrase(degree, removed, dm, dt, g, side),
    term: 'cousin',
  }
}

function cousinPhrase(
  degree: number,
  removed: number,
  dm: number,
  dt: number,
  g?: Gender,
  side?: Side,
): string {
  const base = degree === 1 ? 'cousin' : `${ordinal(degree)} cousin`
  if (removed === 0) return base
  // Target is lower generation → "cousin's son/daughter/grandchild".
  if (dt > dm) return `${base}'s ${descendantTerm(removed, g)}`
  // Target is higher generation → "father's/mother's/parent's cousin", "grandparent's cousin".
  const parentGender: Gender | undefined =
    removed === 1
      ? side === 'paternal'
        ? 'male'
        : side === 'maternal'
          ? 'female'
          : undefined
      : undefined
  return `${ancestorTerm(removed, parentGender)}'s ${base}`
}
