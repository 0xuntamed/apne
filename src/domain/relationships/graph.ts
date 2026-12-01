import type { PartnerStatus } from '@/models'
import type { RelEdge, RelPerson, SiblingKind } from './types'

export interface AncestorInfo {
  depth: number
  /** The immediate parent of the queried person on the path to this ancestor. */
  firstParentId: string | null
}

export interface PartnerEntry {
  id: string
  status?: PartnerStatus
}

/**
 * An immutable view over people and their edges, with the lookups the engine
 * needs. Siblings are DERIVED from shared parents; an explicit sibling edge is
 * only consulted when parents are unknown.
 */
export class RelGraph {
  private persons = new Map<string, RelPerson>()
  private parents = new Map<string, Set<string>>()
  private children = new Map<string, Set<string>>()
  private partners = new Map<string, Map<string, PartnerStatus | undefined>>()
  private friends = new Map<string, Set<string>>()
  private explicitSiblings = new Map<string, Set<string>>()
  private ancestorCache = new Map<string, Map<string, AncestorInfo>>()

  constructor(people: RelPerson[], edges: RelEdge[]) {
    for (const p of people) this.persons.set(p.id, p)

    const add = (m: Map<string, Set<string>>, k: string, v: string) => {
      let s = m.get(k)
      if (!s) m.set(k, (s = new Set()))
      s.add(v)
    }

    for (const e of edges) {
      switch (e.type) {
        case 'parent':
          add(this.parents, e.toId, e.fromId)
          add(this.children, e.fromId, e.toId)
          break
        case 'partner': {
          const link = (a: string, b: string) => {
            let m = this.partners.get(a)
            if (!m) this.partners.set(a, (m = new Map()))
            m.set(b, e.status)
          }
          link(e.fromId, e.toId)
          link(e.toId, e.fromId)
          break
        }
        case 'friend':
          add(this.friends, e.fromId, e.toId)
          add(this.friends, e.toId, e.fromId)
          break
        case 'sibling':
          add(this.explicitSiblings, e.fromId, e.toId)
          add(this.explicitSiblings, e.toId, e.fromId)
          break
      }
    }
  }

  person(id: string): RelPerson | undefined {
    return this.persons.get(id)
  }

  name(id: string): string {
    return this.persons.get(id)?.firstName ?? 'someone'
  }

  parentIdsOf(id: string): string[] {
    return [...(this.parents.get(id) ?? [])]
  }

  childIdsOf(id: string): string[] {
    return [...(this.children.get(id) ?? [])]
  }

  hasParents(id: string): boolean {
    return (this.parents.get(id)?.size ?? 0) > 0
  }

  partnerEntries(id: string): PartnerEntry[] {
    return [...(this.partners.get(id) ?? new Map()).entries()].map(
      ([pid, status]) => ({ id: pid, status }),
    )
  }

  partnerIdsOf(id: string): string[] {
    return [...(this.partners.get(id) ?? new Map()).keys()]
  }

  friendIdsOf(id: string): string[] {
    return [...(this.friends.get(id) ?? [])]
  }

  /** Siblings: everyone who shares a parent, plus explicit-edge siblings. */
  siblingIdsOf(id: string): string[] {
    const out = new Set<string>()
    for (const parent of this.parentIdsOf(id)) {
      for (const child of this.childIdsOf(parent)) {
        if (child !== id) out.add(child)
      }
    }
    for (const s of this.explicitSiblings.get(id) ?? []) {
      if (s !== id) out.add(s)
    }
    return [...out]
  }

  /** Full, half, step, or unknown sibling relationship between two people. */
  siblingKind(a: string, b: string): SiblingKind {
    if (a === b) return 'unknown'
    const aP = this.parents.get(a) ?? new Set<string>()
    const bP = this.parents.get(b) ?? new Set<string>()
    const shared = [...aP].filter((p) => bP.has(p))

    if (shared.length >= 2) return 'full'
    if (shared.length === 1) {
      // A differing known parent on either side makes them half-siblings.
      return aP.size > 1 || bP.size > 1 ? 'half' : 'full'
    }
    // No shared parents: rely on an explicit edge if present.
    if (this.explicitSiblings.get(a)?.has(b)) return 'unknown'
    return 'unknown'
  }

  /**
   * Map of every ancestor (via parent edges) to its depth and the immediate
   * parent of `id` on the path there. Includes `id` itself at depth 0.
   * Cached per person.
   */
  ancestorMap(id: string): Map<string, AncestorInfo> {
    const cached = this.ancestorCache.get(id)
    if (cached) return cached

    const map = new Map<string, AncestorInfo>()
    map.set(id, { depth: 0, firstParentId: null })

    // BFS upward; firstParentId is fixed at the first (depth-1) hop.
    const queue: { node: string; depth: number; first: string | null }[] = [
      { node: id, depth: 0, first: null },
    ]
    while (queue.length) {
      const { node, depth, first } = queue.shift()!
      for (const parent of this.parentIdsOf(node)) {
        const firstParent = depth === 0 ? parent : first
        const existing = map.get(parent)
        if (!existing || existing.depth > depth + 1) {
          map.set(parent, { depth: depth + 1, firstParentId: firstParent })
          queue.push({ node: parent, depth: depth + 1, first: firstParent })
        }
      }
    }

    this.ancestorCache.set(id, map)
    return map
  }
}
