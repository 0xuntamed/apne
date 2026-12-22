import type { Table } from 'dexie'
import { now } from '@/models'
import type { ApneDB } from '../db'

/** Remove a deleted person ID from every row of a group table (households/circles). */
export async function stripMemberFromGroups<
  T extends { id: string; memberIds: string[] },
>(table: Table<T, string>, personId: string): Promise<void> {
  const rows = await table.where('memberIds').equals(personId).toArray()
  for (const row of rows) {
    await table.put({
      ...row,
      memberIds: row.memberIds.filter((m) => m !== personId),
    })
  }
}

/** Remove a deleted person or household ID from all referencing visits. */
export async function stripIdFromVisits(
  database: ApneDB,
  field: 'personIds' | 'householdIds',
  targetId: string,
): Promise<void> {
  const visits = await database.visits
    .filter((v) => v[field].includes(targetId))
    .toArray()
  for (const v of visits) {
    await database.visits.put({
      ...v,
      [field]: v[field].filter((id) => id !== targetId),
      updatedAt: now(),
    })
  }
}
