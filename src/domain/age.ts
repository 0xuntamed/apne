import type { Birth } from '@/models'

/**
 * Age math. Pure and timezone-safe: everything works on `YYYY-MM-DD` strings
 * and never constructs a Date from them (which would drift across timezones).
 */

export interface Age {
  years: number
  /** True when we only know the year / an approximate age. */
  approx: boolean
}

function parseDay(day: string): [number, number, number] {
  const [y, m, d] = day.split('-').map(Number)
  return [y, m, d]
}

/** Completed years between two calendar days. */
export function yearsBetween(fromDay: string, toDay: string): number {
  const [fy, fm, fd] = parseDay(fromDay)
  const [ty, tm, td] = parseDay(toDay)
  let years = ty - fy
  if (tm < fm || (tm === fm && td < fd)) years--
  return years
}

/** Age on a given calendar day, or null when birth is unknown. */
export function ageOn(birth: Birth | undefined, onDay: string): Age | null {
  if (!birth) return null
  switch (birth.kind) {
    case 'date':
      return { years: Math.max(0, yearsBetween(birth.date, onDay)), approx: false }
    case 'year': {
      const [ty] = parseDay(onDay)
      return { years: Math.max(0, ty - birth.year), approx: true }
    }
    case 'approx': {
      const [ty] = parseDay(onDay)
      const [ay] = parseDay(birth.asOf)
      return { years: Math.max(0, birth.approxAge + (ty - ay)), approx: true }
    }
  }
}

export function formatAge(age: Age | null): string | null {
  if (!age) return null
  return age.approx ? `~${age.years}` : `${age.years}`
}

/**
 * "was 2 when you last met · now 4" — the little line that makes the app feel
 * like it's paying attention. Returns null when we lack birth or last-met info,
 * or when the age hasn't changed.
 */
export function sinceLastMet(
  birth: Birth | undefined,
  lastMetAt: string | undefined,
  today: string,
): string | null {
  if (!birth || !lastMetAt) return null
  const then = ageOn(birth, lastMetAt)
  const now = ageOn(birth, today)
  if (!then || !now) return null
  if (then.years === now.years) return null
  const t = formatAge(then)
  const n = formatAge(now)
  return `was ${t} when you last met · now ${n}`
}
