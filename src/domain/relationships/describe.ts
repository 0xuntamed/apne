import { bloodTerm, classifyBlood, sideFromParent } from './blood'
import { RelGraph } from './graph'
import {
  capitalize,
  inLawTerm,
  nieceNephewTerm,
  partnerTerm,
  siblingTerm,
} from './kinship'
import { chainFromPath, shortestPath } from './path'
import type {
  HopKind,
  RelEdge,
  RelationResult,
  RelPerson,
  Side,
} from './types'

export function buildRelGraph(
  people: RelPerson[],
  edges: RelEdge[],
): RelGraph {
  return new RelGraph(people, edges)
}

const BLOOD_HOPS: HopKind[] = ['parent', 'child', 'sibling']

/**
 * The heart of the engine: describe how `targetId` relates to `meId`.
 *
 * Order of resolution:
 *   1. self / manual override
 *   2. pure-blood paths  -> kinship term via LCA classifier (+ half/step nuance)
 *   3. bridged paths     -> named in-law / step / friend labels, else a chain
 *   4. unreachable        -> "No known link"
 */
export function describeRelation(
  graph: RelGraph,
  meId: string,
  targetId: string,
  override?: string,
): RelationResult {
  if (targetId === meId) {
    return {
      label: 'You',
      chain: 'You',
      term: 'self',
      side: 'none',
      isBlood: true,
      path: [],
    }
  }

  const path = shortestPath(graph, meId, targetId)

  if (override && override.trim()) {
    return {
      label: override.trim(),
      chain: path ? chainFromPath(graph, path) : override.trim(),
      side: 'none',
      isBlood: false,
      path: path ?? [],
    }
  }

  if (!path) {
    return {
      label: 'No known link',
      chain: 'No known link',
      side: 'unknown',
      isBlood: false,
      path: [],
    }
  }

  const chain = chainFromPath(graph, path)
  const targetGender = graph.person(targetId)?.gender
  const pureBlood = path.every((h) => BLOOD_HOPS.includes(h.via))

  // --- Blood ---------------------------------------------------------------
  const blood = classifyBlood(graph, meId, targetId)
  if (pureBlood && blood) {
    let { phrase, term } = bloodTerm(
      blood.dm,
      blood.dt,
      targetGender,
      blood.side,
    )
    let side: Side = blood.side

    if (term === 'sibling') {
      const kind = graph.siblingKind(meId, targetId)
      if (kind === 'half') {
        phrase = siblingTerm(targetGender, 'half-')
        term = 'half-sibling'
        side = sharedParentSide(graph, meId, targetId)
      }
    }

    return {
      label: capitalize(`your ${phrase}`),
      chain,
      term,
      side,
      isBlood: true,
      path,
    }
  }

  // Explicit sibling edge with no parents recorded (classifier can't see it).
  if (path.length === 1 && path[0].via === 'sibling') {
    return {
      label: capitalize(`your ${siblingTerm(targetGender)}`),
      chain,
      term: 'sibling',
      side: 'unknown',
      isBlood: true,
      path,
    }
  }

  // Explicit sibling edge followed by descendant hops (no shared parent recorded).
  if (
    pureBlood &&
    path.length >= 2 &&
    path[0].via === 'sibling' &&
    path.slice(1).every((h) => h.via === 'child')
  ) {
    const dt = path.length
    return {
      label: capitalize(`your ${nieceNephewTerm(dt, targetGender)}`),
      chain,
      term: dt === 2 ? 'niece-nephew' : 'grand-niece-nephew',
      side: 'unknown',
      isBlood: true,
      path,
    }
  }

  // --- Bridged (partner / friend somewhere in the path) --------------------
  const vias = path.map((h) => h.via)
  const friendHop = path.find((h) => h.via === 'friend')
  const throughFriend = friendHop ? graph.name(friendHop.id) : undefined
  const lastStatus = path[path.length - 1]?.status

  const named = namedBridge(vias, targetGender, lastStatus)
  const label = named ? capitalize(`your ${named.phrase}`) : chain

  return {
    label,
    chain,
    term: named?.term,
    side: 'none',
    isBlood: false,
    throughFriend,
    path,
  }
}

/** Recognize the common two-hop in-law / step / direct relationships. */
function namedBridge(
  vias: HopKind[],
  g: RelPerson['gender'],
  status?: string,
): { phrase: string; term: string } | undefined {
  const key = vias.join('>')
  const st = status as never
  switch (key) {
    case 'partner':
      return { phrase: partnerTerm(st, g), term: partnerTerm(st, g) }
    case 'friend':
      return undefined // handled by the chain ("your friend X")
    case 'sibling>partner':
    case 'partner>sibling':
      return { phrase: inLawTerm('sibling', g), term: 'sibling-in-law' }
    case 'child>partner':
      return { phrase: inLawTerm('child', g), term: 'child-in-law' }
    case 'partner>parent':
      return { phrase: inLawTerm('parent', g), term: 'parent-in-law' }
    case 'parent>partner':
      return { phrase: `step-${stepBase('parent', g)}`, term: 'step-parent' }
    case 'partner>child':
      return { phrase: `step-${stepBase('child', g)}`, term: 'step-child' }
    default:
      return undefined
  }
}

function stepBase(base: 'parent' | 'child', g: RelPerson['gender']): string {
  if (base === 'parent')
    return g === 'male' ? 'father' : g === 'female' ? 'mother' : 'parent'
  return g === 'male' ? 'son' : g === 'female' ? 'daughter' : 'child'
}

function sharedParentSide(
  graph: RelGraph,
  a: string,
  b: string,
): Side {
  const bParents = new Set(graph.parentIdsOf(b))
  const shared = graph.parentIdsOf(a).find((p) => bParents.has(p))
  return sideFromParent(graph, shared)
}

/** Convenience: build the graph and describe in one call. */
export function describe(
  people: RelPerson[],
  edges: RelEdge[],
  meId: string,
  targetId: string,
  override?: string,
): RelationResult {
  return describeRelation(buildRelGraph(people, edges), meId, targetId, override)
}
