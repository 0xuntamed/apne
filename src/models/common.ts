import { z } from 'zod'

/**
 * Shared scalar schemas used across the data model.
 *
 * Design notes:
 * - IDs are opaque strings (crypto.randomUUID); we validate shape loosely so
 *   imported/older backups don't fail on a stricter UUID format.
 * - Calendar days (birthdays, last-met, life events) are stored as plain
 *   `YYYY-MM-DD` strings with NO time component. This deliberately avoids the
 *   timezone off-by-one bugs you get when you round-trip a Date through UTC.
 * - Machine timestamps (createdAt/updatedAt) are epoch milliseconds.
 */

export const idSchema = z.string().min(1)

/** A calendar day, e.g. "1990-04-17". No time, no timezone. */
export const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date')

/** Epoch milliseconds. */
export const timestampSchema = z.number().int().nonnegative()

export const genderSchema = z.enum(['male', 'female', 'other'])
export type Gender = z.infer<typeof genderSchema>

export function newId(): string {
  return crypto.randomUUID()
}

export function now(): number {
  return Date.now()
}

/** Today's calendar day in the local timezone, as `YYYY-MM-DD`. */
export function today(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
