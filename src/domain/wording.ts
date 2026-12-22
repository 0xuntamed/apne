import type { Birth, Person } from '@/models'
import { daysUntil } from '@/lib/date'
import { ageOn, yearsBetween } from './age'
import type { RelGraph, RelationResult } from './relationships'
import { childTerm, partnerTerm } from './relationships/kinship'

/**
 * Turns records into the short plain sentences the app is made of. Pure: no UI,
 * no database, and nothing is said that the data doesn't support.
 */

/** What the wording needs to know about the family. */
export interface Family {
  meId?: string
  graph?: RelGraph
  peopleById: Map<string, Person>
  relationOf: (id: string) => RelationResult | undefined
}

/** A sentence made of text and people, so a screen can make the names tappable. */
export type Part = string | { id: string; name: string }

export const plain = (parts: Part[]): string =>
  parts.map((p) => (typeof p === 'string' ? p : p.name)).join('')

const SMALL = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six',
  'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
]
export const count = (n: number): string => SMALL[n] ?? String(n)
export const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s)

export function joinParts(items: Part[]): Part[] {
  return items.flatMap((item, i) =>
    i === 0 ? [item] : [i === items.length - 1 ? ' and ' : ', ', item],
  )
}
export const joinWords = (words: string[]): string => plain(joinParts(words))

export interface Pronouns {
  they: string
  them: string
  their: string
  are: string
  were: string
  have: string
  /** Verb ending: "lives" but "they live". */
  s: string
}
export function pronouns(p: Pick<Person, 'gender'>): Pronouns {
  if (p.gender === 'male')
    return { they: 'he', them: 'him', their: 'his', are: 'is', were: 'was', have: 'has', s: 's' }
  if (p.gender === 'female')
    return { they: 'she', them: 'her', their: 'her', are: 'is', were: 'was', have: 'has', s: 's' }
  return { they: 'they', them: 'them', their: 'their', are: 'are', were: 'were', have: 'have', s: '' }
}

// --- Age --------------------------------------------------------------------

export function isBaby(p: Person, on: string): boolean {
  const a = ageOn(p.birth, on)
  return a !== null && a.years < 1
}
export function isChild(p: Person, on: string): boolean {
  const a = ageOn(p.birth, on)
  return a !== null && a.years < 18
}

/** "eleven weeks old", "fifteen months old", "5", "about 27", or null. */
export function ageWords(birth: Birth | undefined, on: string): string | null {
  const age = ageOn(birth, on)
  if (!birth || !age) return null
  if (birth.kind === 'date') {
    const days = daysUntil(on, birth.date)
    if (days < 0) return null
    if (days < 7) return 'just born'
    if (days < 120) {
      const w = Math.floor(days / 7)
      return `${count(w)} ${w === 1 ? 'week' : 'weeks'} old`
    }
    if (age.years < 2) return `${count(Math.floor(days / 30.44))} months old`
    return String(age.years)
  }
  return age.years < 1 ? 'a baby' : `about ${age.years}`
}

/** A whole sentence about age: "She is 5." or "Eleven weeks old." */
export function ageSentence(p: Person, on: string): string {
  const words = ageWords(p.birth, on)
  if (!words) return ''
  const w = pronouns(p)
  return /^(\d|about|a )/.test(words)
    ? `${cap(w.they)} ${w.are} ${words}.`
    : `${cap(words)}.`
}

/** For children only: "She was 3, now 5." Adults don't need the reminder. */
export function growth(p: Person, on: string): string {
  if (!isChild(p, on)) return ''
  if (p.lastMetAt && p.lastMetAt < on) {
    const then = ageOn(p.birth, p.lastMetAt)
    const now = ageOn(p.birth, on)
    if (then && now && then.years >= 1 && then.years !== now.years) {
      const w = pronouns(p)
      const about = then.approx ? 'about ' : ''
      return `${cap(w.they)} ${w.were} ${about}${then.years}, now ${about}${now.years}.`
    }
  }
  return ageSentence(p, on)
}

/** "two years", "five months", "three weeks", for a gap between two days. */
export function gapWords(from: string, to: string): string {
  const days = daysUntil(to, from)
  const n = (k: number, unit: string) => `${count(k)} ${unit}${k === 1 ? '' : 's'}`
  if (days < 14) return n(Math.max(0, days), 'day')
  if (days < 60) return n(Math.floor(days / 7), 'week')
  const years = yearsBetween(from, to)
  if (years < 1) return n(Math.min(11, Math.floor(days / 30.44)), 'month')
  return years === 1 ? 'over a year' : n(years, 'year')
}

/** Sorts oldest first; people with no known age go last. */
export function birthKey(p: Person | undefined): string {
  const b = p?.birth
  if (!b) return '9999'
  if (b.kind === 'date') return b.date
  return String(b.kind === 'year' ? b.year : Number(b.asOf.slice(0, 4)) - b.approxAge)
}

// --- Who they are -----------------------------------------------------------

const link = (f: Family, id: string): Part => ({
  id,
  name: f.peopleById.get(id)?.firstName ?? 'someone',
})

/** Your own relative is named before the person they married. */
function closestFirst(ids: string[], f: Family): string[] {
  const far = (id: string) => f.relationOf(id)?.path.length || 99
  const name = (id: string) => f.peopleById.get(id)?.firstName ?? ''
  return [...ids].sort((a, b) => far(a) - far(b) || name(a).localeCompare(name(b)))
}

function childWord(p: Person, on: string): string {
  if (!isBaby(p, on)) return childTerm(p.gender)
  return p.gender === 'male' ? 'baby boy' : p.gender === 'female' ? 'baby girl' : 'baby'
}

/** Relations best said from your side: your mother, your brother, your grandfather. */
export function isDirect(rel: RelationResult | undefined): boolean {
  if (!rel || rel.path.length === 0) return false
  return rel.path.length === 1 || rel.path.every((h) => h.via === 'parent')
}

/**
 * Who someone is, in a phrase that stands alone and never contains their own
 * name, so it can be used as a clue: "Sana and Yusuf's daughter".
 * Empty when there is no known link.
 */
export function whoIs(p: Person, f: Family, on: string): Part[] {
  if (p.relationOverride?.trim()) return [cap(p.relationOverride.trim())]
  const rel = f.relationOf(p.id)
  if (!rel || !f.graph || rel.path.length === 0) return []
  const { path } = rel
  const last = path[path.length - 1]
  const from = path.length > 1 ? path[path.length - 2].id : f.meId

  if (path.length === 1 && last.via === 'friend') return ['Your friend']
  if (isDirect(rel)) return [rel.label]
  // Grandchildren, parents-in-law and the like already read well from your side.
  if (rel.isBlood && path.every((h) => h.via === 'child')) return [rel.label]
  if (rel.term === 'parent-in-law') return [rel.label]
  if (!from) return [rel.label]

  switch (last.via) {
    case 'partner':
      return [link(f, from), `’s ${partnerTerm(last.status, p.gender)}`]
    case 'child': {
      const parents = closestFirst(f.graph.parentIdsOf(p.id), f).filter((id) => id !== f.meId)
      const named = joinParts((parents.length ? parents : [from]).map((id) => link(f, id)))
      const phrase: Part[] = [...named, `’s ${childWord(p, on)}`]
      return rel.label === 'Your cousin' ? ['Your cousin, ', ...phrase] : phrase
    }
    case 'sibling':
      // "Your mother's sister" tells you more than "your aunt".
      return path.length === 2 && path[0].via === 'parent'
        ? [rel.chain.replace(/'/g, '’')]
        : [link(f, from), `’s ${rel.chain.split("'s ").pop()}`]
    case 'parent':
      return [link(f, from), `’s ${rel.chain.split("'s ").pop()}`]
    case 'friend':
      return [link(f, from), '’s friend']
  }
}

/** Everything worth remembering before you see them, without giving the name away. */
export function reminder(p: Person, on: string): string {
  const w = pronouns(p)
  return [
    growth(p, on),
    p.addressAs ? `You call ${w.them} ${p.addressAs}.` : '',
    p.lastMetAt ? '' : `You haven’t met ${w.them} yet.`,
  ]
    .filter(Boolean)
    .join(' ')
}

/** The full clue for an ordinary day. Empty when there is nothing to go on. */
export function clueFor(p: Person, f: Family, on: string): string {
  const who = plain(whoIs(p, f, on))
  // "Your friend" alone could be anyone, so add where they are or what they do.
  const vague = !who || who === 'Your friend'
  const detail = vague ? [p.work, p.city && `In ${p.city}`].filter(Boolean) : []
  if (vague && detail.length === 0 && p.photoIds.length === 0) return ''
  return [who && `${who}.`, ...detail.map((d) => `${d}.`), reminder(p, on)]
    .filter(Boolean)
    .join(' ')
}

/** The rest of someone's close family, for people not already named in `whoIs`. */
export function familySentences(p: Person, f: Family, on: string): Part[][] {
  if (!f.graph) return []
  const g = f.graph
  const w = pronouns(p)
  const said = new Set(
    whoIs(p, f, on).flatMap((x) => (typeof x === 'string' ? [] : [x.id])),
  )
  const known = (ids: string[]) =>
    ids.filter((id) => id !== f.meId && !said.has(id) && f.peopleById.has(id))
  const out: Part[][] = []

  const partners = g.partnerEntries(p.id).filter((e) => known([e.id]).length)
  for (const e of partners) {
    const word = partnerTerm(e.status, f.peopleById.get(e.id)?.gender)
    out.push(
      e.status === 'married'
        ? ['Married to ', link(f, e.id), '.']
        : [`${cap(w.their)} ${word} is `, link(f, e.id), '.'],
    )
  }

  const group = (ids: string[], one: (p: Person) => string, many: string) => {
    const list = known(ids)
    if (!list.length) return
    const single = list.length === 1
    const noun = single ? one(f.peopleById.get(list[0])!) : many
    out.push([
      `${cap(w.their)} ${noun} ${single ? 'is' : 'are'} `,
      ...joinParts(list.map((id) => link(f, id))),
      '.',
    ])
  }
  const oldestFirst = (ids: string[]) =>
    [...ids].sort((a, b) =>
      birthKey(f.peopleById.get(a)).localeCompare(birthKey(f.peopleById.get(b))),
    )
  group(oldestFirst(g.childIdsOf(p.id)), (c) => childTerm(c.gender), 'children')
  group(
    closestFirst(g.parentIdsOf(p.id), f),
    (x) => (x.gender === 'male' ? 'father' : x.gender === 'female' ? 'mother' : 'parent'),
    'parents',
  )
  const siblings = known(oldestFirst(g.siblingIdsOf(p.id))).map((id) => f.peopleById.get(id)!)
  const all = (sex: string) => siblings.every((s) => s.gender === sex)
  group(
    siblings.map((s) => s.id),
    (s) => (s.gender === 'male' ? 'brother' : s.gender === 'female' ? 'sister' : 'sibling'),
    all('male') ? 'brothers' : all('female') ? 'sisters' : 'brothers and sisters',
  )
  return out
}
