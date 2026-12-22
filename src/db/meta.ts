import { db, type ApneDB } from './db'

/** Well-known meta keys. */
export const META = {
  meId: 'meId',
  seededAt: 'seededAt',
  theme: 'theme', // 'light' | 'dark' | 'system'
  dailyOff: 'dailyOff', // true: no person on ordinary days, only visits
  notNow: 'notNow', // the day you put off saying who you saw
} as const

export async function getMeta<T>(
  key: string,
  database: ApneDB = db,
): Promise<T | undefined> {
  const row = await database.meta.get(key)
  return row?.value as T | undefined
}

export async function setMeta(
  key: string,
  value: unknown,
  database: ApneDB = db,
): Promise<void> {
  await database.meta.put({ key, value })
}

export function getMeId(database: ApneDB = db): Promise<string | undefined> {
  return getMeta<string>(META.meId, database)
}

export function setMeId(id: string, database: ApneDB = db): Promise<void> {
  return setMeta(META.meId, id, database)
}
