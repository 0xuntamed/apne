import type { Household, LifeEvent, Person, Visit } from '@/models'
import { today as dayOf } from '@/models'
import { childTerm, partnerTerm } from './relationships/kinship'
import {
  birthKey,
  cap,
  isBaby,
  isDirect,
  plain,
  pronouns,
  whoIs,
  type Family,
} from './wording'

/** Someone in a list, described against the people just above them. */
export interface Listed {
  person: Person
  /** "Khala's daughter", then "Her husband", then "Their son". */
  near: string
}

export interface HomeGroup {
  household?: Household
  title: string
  people: Listed[]
}

/**
 * Order people so each one can be described by the one before: the closest to
 * you first, then their partner, then their children from oldest to youngest.
 */
export function arrange(ids: string[], f: Family, on: string): Listed[] {
  const left = new Set(
    ids.filter((id) => id !== f.meId && f.peopleById.has(id)),
  )
  const out: Listed[] = []
  const get = (id: string) => f.peopleById.get(id)!
  const g = f.graph
  const alone = (p: Person) => plain(whoIs(p, f, on))
  const distance = (id: string) => f.relationOf(id)?.path.length || Infinity

  const emit = (p: Person, near: string) => {
    left.delete(p.id)
    out.push({ person: p, near })
    if (!g) return

    const entry = g.partnerEntries(p.id).find((e) => left.has(e.id))
    const partner = entry && get(entry.id)
    if (partner) {
      left.delete(partner.id)
      out.push({
        person: partner,
        near:
          partner.relationOverride?.trim() || isDirect(f.relationOf(partner.id))
            ? alone(partner)
            : `${cap(pronouns(p).their)} ${partnerTerm(entry.status, partner.gender)}`,
      })
    }

    const kids = [...new Set([p, partner].flatMap((x) => (x ? g.childIdsOf(x.id) : [])))]
      .filter((id) => left.has(id))
      .map(get)
      .sort((a, b) => birthKey(a).localeCompare(birthKey(b)))
    // "Their" only works while the couple is still the last thing you read.
    let clear = true
    for (const kid of kids) {
      if (!left.has(kid.id)) continue
      const parents = g.parentIdsOf(kid.id)
      const couple = partner ? [p.id, partner.id] : [p.id]
      const same = parents.length === couple.length && couple.every((id) => parents.includes(id))
      const word = !isBaby(kid, on)
        ? childTerm(kid.gender)
        : kid.gender === 'male' ? 'baby boy' : kid.gender === 'female' ? 'baby girl' : 'baby'
      const before = out.length
      emit(
        kid,
        clear && same && !kid.relationOverride?.trim() && !isDirect(f.relationOf(kid.id))
          ? `${partner ? 'Their' : cap(pronouns(p).their)} ${word}`
          : alone(kid),
      )
      if (out.length > before + 1) clear = false
    }
  }

  while (left.size) {
    const next = [...left].reduce((a, b) => (distance(b) < distance(a) ? b : a))
    emit(get(next), alone(get(next)))
  }
  return out
}

/**
 * Who you'll meet on a visit, home by home. A partner or child who has no home
 * of their own yet is listed with their family, so nobody new is missed.
 */
export function visitHomes(
  visit: Pick<Visit, 'householdIds' | 'personIds'>,
  households: Household[],
  f: Family,
  on: string,
): HomeGroup[] {
  const housed = new Set(households.flatMap((h) => h.memberIds))
  const taken = new Set<string>()
  const usable = (id: string) => {
    const p = f.peopleById.get(id)
    return Boolean(p && !p.isMe && !p.passed && !taken.has(id))
  }
  const take = (ids: string[]) => {
    const mine = [...new Set(ids)].filter(usable)
    mine.forEach((id) => taken.add(id))
    return mine
  }
  const unhousedFamily = (ids: string[]) =>
    ids.flatMap((id) =>
      [...(f.graph?.partnerIdsOf(id) ?? []), ...(f.graph?.childIdsOf(id) ?? [])].filter(
        (x) => !housed.has(x),
      ),
    )

  const groups: HomeGroup[] = []
  for (const hid of visit.householdIds) {
    const household = households.find((h) => h.id === hid)
    if (!household) continue
    let ids = take(household.memberIds)
    ids = [...ids, ...take(unhousedFamily(ids))]
    if (ids.length) groups.push({ household, title: household.name, people: arrange(ids, f, on) })
  }
  const others = take(visit.personIds)
  if (others.length) {
    groups.push({
      title: groups.length ? 'Also there' : 'Who you’ll see',
      people: arrange(others, f, on),
    })
  }
  return groups
}

/**
 * What has happened since you last met. An event with no date counts from the
 * day you wrote it down. Someone's own birth is left out: their age says it.
 */
export function newsSince(p: Person, events: LifeEvent[], graph?: Family['graph']): LifeEvent[] {
  return events
    .filter((e) => e.personIds.includes(p.id) && !isOwnBirth(p, e, graph))
    .filter((e) => {
      if (!p.lastMetAt) return true
      return e.date ? e.date >= p.lastMetAt : dayOf(new Date(e.createdAt)) > p.lastMetAt
    })
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3)
}

/** True for the "born" event of the baby, not of the parents it also names. */
export function isOwnBirth(p: Person, e: LifeEvent, graph?: Family['graph']): boolean {
  if (e.type !== 'born') return false
  return !e.personIds.some((id) => id !== p.id && graph?.childIdsOf(p.id).includes(id))
}
