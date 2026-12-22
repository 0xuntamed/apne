import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { db, type MetaRow } from '@/db'
import {
  audioSchema,
  circleSchema,
  householdSchema,
  lifeEventSchema,
  personSchema,
  photoSchema,
  relationshipSchema,
  reviewCardSchema,
  visitSchema,
  type Audio,
  type Circle,
  type Household,
  type LifeEvent,
  type Person,
  type Photo,
  type Relationship,
  type ReviewCard,
  type Visit,
} from '@/models'
import { asBufferSource, decryptBytes, encryptBytes, isEncrypted } from './crypto'
import { z } from 'zod'

export const BACKUP_VERSION = 1

export const metaRowSchema = z.object({
  key: z.string().min(1),
  value: z.unknown(),
})

export const photoMetaSchema = photoSchema.omit({ blob: true })
export const audioMetaSchema = audioSchema.omit({ blob: true })

export interface ParsedBackup {
  encrypted: boolean
  people: Person[]
  relationships: Relationship[]
  households: Household[]
  circles: Circle[]
  lifeEvents: LifeEvent[]
  visits: Visit[]
  reviewCards: ReviewCard[]
  meta: MetaRow[]
  photos: Photo[]
  audio: Audio[]
}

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

/**
 * Decrypt (if needed), unzip, and Zod-validate every table and media blob entry
 * before touching IndexedDB.
 */
export async function parseBackup(
  inputBytes: Uint8Array,
  passphrase?: string,
): Promise<ParsedBackup> {
  let bytes: Uint8Array<ArrayBufferLike> = inputBytes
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

  let parsed: unknown
  try {
    parsed = JSON.parse(strFromU8(dataU8))
  } catch {
    throw new Error('This backup contains invalid JSON')
  }

  const t = (parsed as { tables?: Record<string, unknown> } | null)?.tables
  if (!t || typeof t !== 'object' || !Array.isArray(t.people)) {
    throw new Error('This does not look like an Apne backup')
  }

  const people = z.array(personSchema).parse(t.people)
  const relationships = z.array(relationshipSchema).parse(t.relationships ?? [])
  const households = z.array(householdSchema).parse(t.households ?? [])
  const circles = z.array(circleSchema).parse(t.circles ?? [])
  const lifeEvents = z.array(lifeEventSchema).parse(t.lifeEvents ?? [])
  const visits = z.array(visitSchema).parse(t.visits ?? [])
  const reviewCards = z.array(reviewCardSchema).parse(t.reviewCards ?? [])
  const meta: MetaRow[] = z
    .array(metaRowSchema)
    .parse(t.meta ?? [])
    .map((row) => ({ key: row.key, value: row.value }))

  const photoMetas = z.array(photoMetaSchema).parse(t.photos ?? [])
  const audioMetas = z.array(audioMetaSchema).parse(t.audio ?? [])

  const photos = restoreMediaBlobs<Omit<Photo, 'blob'>, Photo>(
    files,
    photoMetas,
    'photo',
    () => 'image/webp',
  )
  const audio = restoreMediaBlobs<Omit<Audio, 'blob'>, Audio>(
    files,
    audioMetas,
    'audio',
    (m) => m.mime || 'audio/webm',
  )

  return {
    encrypted,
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
  }
}

function restoreMediaBlobs<
  M extends { id: string },
  R extends M & { blob: Blob },
>(
  files: Record<string, Uint8Array>,
  metas: M[],
  kind: 'photo' | 'audio',
  mimeOf: (meta: M) => string,
): R[] {
  return metas.map((m) => {
    const entry = files[`blob/${kind}/${m.id}`]
    if (!entry) {
      throw new Error(`Backup is missing ${kind} blob for ${m.id}`)
    }
    return {
      ...m,
      blob: new Blob([asBufferSource(entry)], { type: mimeOf(m) }),
    } as R
  })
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
  const bytes = new Uint8Array(await file.arrayBuffer())
  const parsed = await parseBackup(bytes, passphrase)

  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.people.bulkAdd(parsed.people)
    await db.relationships.bulkAdd(parsed.relationships)
    await db.households.bulkAdd(parsed.households)
    await db.circles.bulkAdd(parsed.circles)
    await db.lifeEvents.bulkAdd(parsed.lifeEvents)
    await db.visits.bulkAdd(parsed.visits)
    await db.reviewCards.bulkAdd(parsed.reviewCards)
    await db.meta.bulkAdd(parsed.meta)
    await db.photos.bulkAdd(parsed.photos)
    await db.audio.bulkAdd(parsed.audio)
  })

  return { people: parsed.people.length, encrypted: parsed.encrypted }
}
