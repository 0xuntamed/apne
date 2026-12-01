import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { clearDatabase, db } from '@/db'
import {
  personSchema,
  relationshipSchema,
  type Audio,
  type Photo,
} from '@/models'
import { asBufferSource, decryptBytes, encryptBytes, isEncrypted } from './crypto'
import { z } from 'zod'

export const BACKUP_VERSION = 1

/**
 * A single portable backup: a zip of `data.json` (every table) plus the photo
 * and audio blobs, optionally wrapped in passphrase encryption. Fully offline.
 */
export async function exportBackup(passphrase?: string): Promise<Blob> {
  const [
    people,
    relationships,
    households,
    circles,
    lifeEvents,
    visits,
    reviewCards,
    meta,
    photos,
    audio,
  ] = await Promise.all([
    db.people.toArray(),
    db.relationships.toArray(),
    db.households.toArray(),
    db.circles.toArray(),
    db.lifeEvents.toArray(),
    db.visits.toArray(),
    db.reviewCards.toArray(),
    db.meta.toArray(),
    db.photos.toArray(),
    db.audio.toArray(),
  ])

  const files: Record<string, Uint8Array<ArrayBufferLike>> = {}
  for (const p of photos) {
    files[`blob/photo/${p.id}`] = new Uint8Array(await p.blob.arrayBuffer())
  }
  for (const a of audio) {
    files[`blob/audio/${a.id}`] = new Uint8Array(await a.blob.arrayBuffer())
  }

  const data = {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    tables: {
      people,
      relationships,
      households,
      circles,
      lifeEvents,
      visits,
      reviewCards,
      meta,
      // Blobs live as zip files; here we keep only their metadata.
      photos: photos.map(({ blob: _blob, ...m }) => m),
      audio: audio.map(({ blob: _blob, ...m }) => m),
    },
  }
  files['data.json'] = strToU8(JSON.stringify(data))

  const zipped = zipSync(files, { level: 6 })
  const out = passphrase ? await encryptBytes(zipped, passphrase) : zipped
  return new Blob([asBufferSource(out)], { type: 'application/octet-stream' })
}

export interface ImportResult {
  people: number
  encrypted: boolean
}

/** Replace all data with the contents of a backup file. */
export async function importBackup(
  file: Blob,
  passphrase?: string,
): Promise<ImportResult> {
  let bytes: Uint8Array<ArrayBufferLike> = new Uint8Array(await file.arrayBuffer())
  const encrypted = isEncrypted(bytes)
  if (encrypted) {
    if (!passphrase) throw new Error('This backup is encrypted — enter its passphrase')
    bytes = await decryptBytes(bytes, passphrase)
  }

  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes)
  } catch {
    throw new Error('Could not read this file as an Apne backup')
  }

  const dataU8 = files['data.json']
  if (!dataU8) throw new Error('This backup is missing its data')
  const parsed = JSON.parse(strFromU8(dataU8))
  const t = parsed?.tables
  if (!t || !Array.isArray(t.people)) {
    throw new Error('This does not look like an Apne backup')
  }

  // Validate the two core tables; trust the rest (they were written by us).
  const people = z.array(personSchema).parse(t.people)
  const relationships = z.array(relationshipSchema).parse(t.relationships ?? [])

  const photos: Photo[] = (t.photos ?? []).map((m: Omit<Photo, 'blob'>) => ({
    ...m,
    blob: new Blob([asBufferSource(files[`blob/photo/${m.id}`] ?? new Uint8Array())], {
      type: 'image/webp',
    }),
  }))
  const audio: Audio[] = (t.audio ?? []).map((m: Omit<Audio, 'blob'>) => ({
    ...m,
    blob: new Blob([asBufferSource(files[`blob/audio/${m.id}`] ?? new Uint8Array())], {
      type: m.mime || 'audio/webm',
    }),
  }))

  await clearDatabase()
  await db.transaction('rw', db.tables, async () => {
    await db.people.bulkAdd(people)
    await db.relationships.bulkAdd(relationships)
    await db.households.bulkAdd(t.households ?? [])
    await db.circles.bulkAdd(t.circles ?? [])
    await db.lifeEvents.bulkAdd(t.lifeEvents ?? [])
    await db.visits.bulkAdd(t.visits ?? [])
    await db.reviewCards.bulkAdd(t.reviewCards ?? [])
    await db.meta.bulkAdd(t.meta ?? [])
    await db.photos.bulkAdd(photos)
    await db.audio.bulkAdd(audio)
  })

  return { people: people.length, encrypted }
}
