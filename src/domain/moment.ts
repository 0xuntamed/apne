import type { Visit } from '@/models'
import { addDays, daysUntil } from '@/lib/date'

/**
 * Apne follows the rhythm of a visit: quiet most of the year, then the evening
 * before, the visit itself, and the way home.
 */
export type Moment =
  | { kind: 'day' }
  | { kind: 'eve' | 'room' | 'home'; visit: Visit }

/** How long after a visit Apne still asks who you saw. */
export const ASK_FOR_DAYS = 14

export const lastDay = (v: Visit): string => v.endDate ?? v.date

export function currentMoment(visits: Visit[], today: string): Moment {
  const open = visits
    .filter((v) => !v.closedAt)
    .sort((a, b) => a.date.localeCompare(b.date))

  const room = open.find((v) => v.date <= today && today <= lastDay(v))
  if (room) return { kind: 'room', visit: room }

  const tomorrow = addDays(today, 1)
  const eve = open.find((v) => v.date === tomorrow)
  if (eve) return { kind: 'eve', visit: eve }

  // The most recent visit you haven't told Apne about yet.
  const home = open
    .filter((v) => lastDay(v) < today && daysUntil(today, lastDay(v)) <= ASK_FOR_DAYS)
    .pop()
  if (home) return { kind: 'home', visit: home }

  return { kind: 'day' }
}

/** The next visit still ahead, if any. */
export function nextVisit(visits: Visit[], today: string): Visit | undefined {
  return visits
    .filter((v) => !v.closedAt && v.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
}

export const visitLabel = (v: Visit): string => v.place || v.title
