import type { Gender, PartnerStatus } from '@/models'

/**
 * Kinship vocabulary. Every function falls back to a gender-neutral term when
 * gender is unknown, so the engine never guesses someone's gender from a name.
 */

const greats = (n: number) => 'great-'.repeat(Math.max(0, n))

export function parentTerm(g?: Gender): string {
  return g === 'male' ? 'father' : g === 'female' ? 'mother' : 'parent'
}

export function childTerm(g?: Gender): string {
  return g === 'male' ? 'son' : g === 'female' ? 'daughter' : 'child'
}

export function siblingTerm(g?: Gender, prefix = ''): string {
  const base =
    g === 'male' ? 'brother' : g === 'female' ? 'sister' : 'sibling'
  return prefix + base
}

/** ancestors: 1 = parent, 2 = grandparent, 3 = great-grandparent … */
export function ancestorTerm(depth: number, g?: Gender): string {
  if (depth <= 1) return parentTerm(g)
  const base =
    g === 'male'
      ? 'grandfather'
      : g === 'female'
        ? 'grandmother'
        : 'grandparent'
  return greats(depth - 2) + base
}

/** descendants: 1 = child, 2 = grandchild, 3 = great-grandchild … */
export function descendantTerm(depth: number, g?: Gender): string {
  if (depth <= 1) return childTerm(g)
  const base =
    g === 'male' ? 'grandson' : g === 'female' ? 'granddaughter' : 'grandchild'
  return greats(depth - 2) + base
}

/** parent's sibling: 2 = aunt/uncle, 3 = great-aunt/uncle … */
export function auntUncleTerm(dm: number, g?: Gender): string {
  const base =
    g === 'male' ? 'uncle' : g === 'female' ? 'aunt' : "parent's sibling"
  return greats(dm - 2) + base
}

/** sibling's descendant: 2 = niece/nephew, 3 = grand-niece/nephew … */
export function nieceNephewTerm(dt: number, g?: Gender): string {
  const base =
    g === 'male' ? 'nephew' : g === 'female' ? 'niece' : "sibling's child"
  return 'grand-'.repeat(Math.max(0, dt - 2)) + base
}

export function partnerTerm(status?: PartnerStatus, g?: Gender): string {
  switch (status) {
    case 'married':
      return g === 'male' ? 'husband' : g === 'female' ? 'wife' : 'spouse'
    case 'engaged':
      return g === 'female' ? 'fiancée' : 'fiancé'
    case 'separated':
      return g === 'male'
        ? 'ex-husband'
        : g === 'female'
          ? 'ex-wife'
          : 'ex-partner'
    case 'partner':
    default:
      return 'partner'
  }
}

/** sibling-in-law / son-in-law / mother-in-law … */
export function inLawTerm(base: 'sibling' | 'child' | 'parent', g?: Gender): string {
  const core =
    base === 'sibling'
      ? siblingTerm(g)
      : base === 'child'
        ? childTerm(g)
        : parentTerm(g)
  return `${core}-in-law`
}

const ORDINALS = [
  'zeroth',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
]
export function ordinal(n: number): string {
  return ORDINALS[n] ?? `${n}th`
}

export function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s
}
