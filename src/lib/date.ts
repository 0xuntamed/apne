const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** "2026-10-05" -> "5 Oct 2026". Input is a plain calendar day. */
export function prettyDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return day
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** "2026-10-05" -> "Oct 2026". */
export function prettyMonth(day: string): string {
  const [y, m] = day.split('-').map(Number)
  if (!y || !m) return day
  return `${MONTHS[m - 1]} ${y}`
}

function toUtcMidnight(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1)
}

/** Add `n` days to a calendar day, returning a `YYYY-MM-DD` string. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + n))
  const yy = dt.getUTCFullYear()
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(dt.getUTCDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

/** Whole days from `today` to `day` (negative = in the past). */
export function daysUntil(day: string, today: string): number {
  const a = toUtcMidnight(today)
  const b = toUtcMidnight(day)
  return Math.round((b - a) / 86_400_000)
}

/** Friendly countdown: "Today", "Tomorrow", "in 5 days", "3 days ago". */
export function countdown(day: string, today: string): string {
  const d = daysUntil(day, today)
  if (d === 0) return 'Today'
  if (d === 1) return 'Tomorrow'
  if (d === -1) return 'Yesterday'
  if (d > 1) return `in ${d} days`
  return `${-d} days ago`
}

/** "tomorrow", "in 5 days", or "on 5 March" once it's further off. */
export function whenWords(day: string, today: string): string {
  const d = daysUntil(day, today)
  if (d === 0) return 'today'
  if (d === 1) return 'tomorrow'
  if (d > 1 && d <= 14) return `in ${d} days`
  const [y, m, n] = day.split('-').map(Number)
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })
  return `on ${n} ${month}${day.slice(0, 4) === today.slice(0, 4) || (d > 0 && d < 180) ? '' : ` ${y}`}`
}
