import type { Household, LifeEvent, Person, Visit } from '@/models'
import { ageOn, formatAge, sinceLastMet } from './age'
import type { RelationResult } from './relationships'

/**
 * Assembles a visit prep sheet: who you'll meet, grouped by household, with the
 * little context that helps a name stick — relation, age now, what changed, and
 * flags for people you've never met or who were added since your last visit.
 *
 * Pure: it takes resolved data in and returns a plain structure, so it is easy
 * to test and has no DB/UI coupling.
 */

export interface PrepEntry {
  person: Person
  relationLabel: string
  ageLabel: string | null
  /** "was 2 when you last met · now 4" */
  changeLine: string | null
  /** Life updates you may not know about yet (since you last met them). */
  updates: LifeEvent[]
  neverMet: boolean
  newSinceLastVisit: boolean
}

export interface PrepGroup {
  household?: Household
  title: string
  entries: PrepEntry[]
}

export interface PrepSheet {
  attendeeCount: number
  neverMetCount: number
  groups: PrepGroup[]
}

export interface PrepDeps {
  people: Person[]
  households: Household[]
  lifeEvents: LifeEvent[]
  relationOf: (id: string) => RelationResult | undefined
  today: string
  /** Date of the previous visit, to flag newly-added people. */
  prevVisitDate?: string
}

export function buildPrepSheet(visit: Visit, deps: PrepDeps): PrepSheet {
  const { people, households, lifeEvents, relationOf, today, prevVisitDate } =
    deps
  const peopleById = new Map(people.map((p) => [p.id, p]))

  // Resolve attendees: explicitly-listed people + members of listed households.
  const attendeeIds = new Set<string>(visit.personIds)
  for (const hid of visit.householdIds) {
    const h = households.find((x) => x.id === hid)
    h?.memberIds.forEach((m) => attendeeIds.add(m))
  }
  // You don't need to be prepped on yourself.
  for (const p of people) if (p.isMe) attendeeIds.delete(p.id)

  const prevTs = prevVisitDate
    ? new Date(`${prevVisitDate}T00:00:00`).getTime()
    : undefined

  const makeEntry = (person: Person): PrepEntry => {
    const neverMet = !person.lastMetAt
    const updates = lifeEvents
      .filter(
        (e) =>
          e.personIds.includes(person.id) &&
          (neverMet || (e.date && person.lastMetAt && e.date >= person.lastMetAt)),
      )
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
      .slice(0, 3)

    return {
      person,
      relationLabel: relationOf(person.id)?.label ?? '',
      ageLabel: formatAge(ageOn(person.birth, today)),
      changeLine: sinceLastMet(person.birth, person.lastMetAt, today),
      updates,
      neverMet,
      newSinceLastVisit:
        prevTs !== undefined && person.createdAt > prevTs,
    }
  }

  const assigned = new Set<string>()
  const groups: PrepGroup[] = []

  for (const hid of visit.householdIds) {
    const h = households.find((x) => x.id === hid)
    if (!h) continue
    const entries = h.memberIds
      .filter((id) => attendeeIds.has(id) && peopleById.has(id))
      .map((id) => {
        assigned.add(id)
        return makeEntry(peopleById.get(id)!)
      })
    if (entries.length) groups.push({ household: h, title: h.name, entries })
  }

  const loose = [...attendeeIds]
    .filter((id) => !assigned.has(id) && peopleById.has(id))
    .map((id) => makeEntry(peopleById.get(id)!))
    .sort((a, b) => a.person.firstName.localeCompare(b.person.firstName))
  if (loose.length) groups.push({ title: 'Also visiting', entries: loose })

  const all = groups.flatMap((g) => g.entries)
  return {
    attendeeCount: all.length,
    neverMetCount: all.filter((e) => e.neverMet).length,
    groups,
  }
}
