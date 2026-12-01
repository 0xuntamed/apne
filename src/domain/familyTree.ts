import type { Person } from '@/models'
import type { RelGraph } from './relationships'

/**
 * A focus-centered family tree. We climb up to the focus's parent(s) so the
 * focus sits with their siblings, then render down through children and
 * grandchildren. Partners are carried on the node (drawn side by side); a
 * couple's children hang beneath the couple.
 *
 * Pure: takes a graph + people map, returns a nested structure the UI draws.
 */
export interface TreeNode {
  person: Person
  partners: Person[]
  children: TreeNode[]
}

export interface TreeOptions {
  /** Generations to climb above the focus for the root (default 1 = parents). */
  up?: number
  /** Generations to descend below the focus (default 2). */
  down?: number
}

export function rootOf(
  focusId: string,
  graph: RelGraph,
  up: number,
  has: (id: string) => boolean,
): string {
  let rootId = focusId
  for (let i = 0; i < up; i++) {
    const parents = graph.parentIdsOf(rootId).filter(has)
    if (parents.length === 0) break
    rootId = parents[0]
  }
  return rootId
}

export function buildFamilyTree(
  focusId: string,
  graph: RelGraph,
  peopleById: Map<string, Person>,
  opts: TreeOptions = {},
): TreeNode | null {
  const up = opts.up ?? 1
  const down = opts.down ?? 2
  const maxDepth = up + down

  if (!peopleById.has(focusId)) return null
  const rootId = rootOf(focusId, graph, up, (id) => peopleById.has(id))

  const visited = new Set<string>()

  const build = (personId: string, depth: number): TreeNode | null => {
    const person = peopleById.get(personId)
    if (!person || visited.has(personId)) return null
    visited.add(personId)

    const partners = graph
      .partnerIdsOf(personId)
      .map((id) => peopleById.get(id))
      .filter((p): p is Person => Boolean(p))
    partners.forEach((p) => visited.add(p.id))

    // Children of this couple (person + partners), de-duplicated.
    const childIds = new Set<string>(graph.childIdsOf(personId))
    partners.forEach((p) => graph.childIdsOf(p.id).forEach((c) => childIds.add(c)))

    const children: TreeNode[] = []
    if (depth < maxDepth) {
      for (const cid of childIds) {
        const node = build(cid, depth + 1)
        if (node) children.push(node)
      }
    }

    return { person, partners, children }
  }

  return build(rootId, 0)
}

/** Count the people in a tree (focus + everyone shown). */
export function countTree(node: TreeNode | null): number {
  if (!node) return 0
  return (
    1 +
    node.partners.length +
    node.children.reduce((sum, c) => sum + countTree(c), 0)
  )
}
