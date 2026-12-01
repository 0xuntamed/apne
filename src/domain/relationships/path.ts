import { RelGraph } from './graph'
import {
  capitalize,
  childTerm,
  parentTerm,
  partnerTerm,
  siblingTerm,
} from './kinship'
import type { HopKind, PathHop } from './types'

interface Back {
  fromId: string
  via: HopKind
  status?: string
}

/**
 * Shortest Me -> target path over primitive hops (parent, child, sibling,
 * partner, friend). Neighbours are expanded in a fixed priority so that, among
 * equally short paths, blood links win and results are deterministic.
 *
 * Returns the hops after Me (so Me -> Me is []). Returns null if unreachable.
 */
export function shortestPath(
  graph: RelGraph,
  meId: string,
  targetId: string,
): PathHop[] | null {
  if (meId === targetId) return []

  const back = new Map<string, Back>()
  const seen = new Set<string>([meId])
  let frontier = [meId]

  while (frontier.length) {
    const next: string[] = []
    for (const node of frontier) {
      for (const n of neighbours(graph, node)) {
        if (seen.has(n.id)) continue
        seen.add(n.id)
        back.set(n.id, { fromId: node, via: n.via, status: n.status })
        if (n.id === targetId) return reconstruct(back, meId, targetId)
        next.push(n.id)
      }
    }
    frontier = next
  }
  return null
}

interface Neighbour {
  id: string
  via: HopKind
  status?: string
}

// Expansion priority decides which of several equally-short paths wins. Partner
// comes before child/sibling so a direct relationship to ME (e.g. a step-child
// via my partner) beats a longer-feeling route through a blood relative (my
// child's half-sibling). Parent stays first so a step-parent reads as such.
function neighbours(graph: RelGraph, id: string): Neighbour[] {
  const out: Neighbour[] = []
  for (const p of graph.parentIdsOf(id)) out.push({ id: p, via: 'parent' })
  for (const p of graph.partnerEntries(id))
    out.push({ id: p.id, via: 'partner', status: p.status })
  for (const c of graph.childIdsOf(id)) out.push({ id: c, via: 'child' })
  for (const s of graph.siblingIdsOf(id)) out.push({ id: s, via: 'sibling' })
  for (const f of graph.friendIdsOf(id)) out.push({ id: f, via: 'friend' })
  return out
}

function reconstruct(
  back: Map<string, Back>,
  meId: string,
  targetId: string,
): PathHop[] {
  const hops: PathHop[] = []
  let cur = targetId
  while (cur !== meId) {
    const b = back.get(cur)!
    hops.push({ id: cur, via: b.via, status: b.status as never })
    cur = b.fromId
  }
  hops.reverse()
  return hops
}

/**
 * A readable possessive chain for a path, e.g. "Your mother's sister's son" or
 * "Your friend Ali's wife". This is the universal fallback label.
 */
export function chainFromPath(graph: RelGraph, path: PathHop[]): string {
  if (path.length === 0) return 'You'

  const pieces = path.map((hop) => {
    const g = graph.person(hop.id)?.gender
    switch (hop.via) {
      case 'parent':
        return parentTerm(g)
      case 'child':
        return childTerm(g)
      case 'sibling':
        return siblingTerm(g)
      case 'partner':
        return partnerTerm(hop.status, g)
      case 'friend':
        return `friend ${graph.name(hop.id)}`
      default:
        return 'relative'
    }
  })

  return capitalize(`your ${pieces.join("'s ")}`)
}
