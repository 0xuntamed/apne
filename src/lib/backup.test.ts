import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { BACKUP_VERSION, parseBackup } from './backup'
import { encryptBytes } from './crypto'

const TS = 1_700_000_000_000

function makeValidTables() {
  return {
    people: [
      {
        id: 'p1',
        firstName: 'Zara',
        photoIds: ['ph1'],
        audioId: 'au1',
        isMe: false,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'p2',
        firstName: 'Tariq',
        photoIds: [],
        isMe: true,
        createdAt: TS,
        updatedAt: TS,
      },
    ],
    relationships: [
      {
        id: 'r1',
        type: 'parent',
        fromId: 'p2',
        toId: 'p1',
      },
    ],
    households: [
      {
        id: 'h1',
        name: 'Lahore House',
        city: 'Lahore',
        memberIds: ['p1', 'p2'],
      },
    ],
    circles: [
      {
        id: 'c1',
        name: 'Family',
        memberIds: ['p1'],
      },
    ],
    lifeEvents: [
      {
        id: 'le1',
        personIds: ['p1'],
        type: 'school',
        date: '2024-09-01',
        createdAt: TS,
      },
    ],
    visits: [
      {
        id: 'v1',
        title: 'Eid Dinner',
        date: '2026-04-01',
        householdIds: ['h1'],
        personIds: ['p1'],
        createdAt: TS,
        updatedAt: TS,
      },
    ],
    reviewCards: [
      {
        id: 'rc1',
        personId: 'p1',
        kind: 'face-to-name',
        ease: 2.5,
        interval: 1,
        reps: 1,
        lapses: 0,
        dueAt: '2026-04-02',
        createdAt: TS,
      },
    ],
    meta: [{ key: 'meId', value: 'p2' }],
    photos: [
      {
        id: 'ph1',
        width: 128,
        height: 128,
        createdAt: TS,
      },
    ],
    audio: [
      {
        id: 'au1',
        mime: 'audio/webm',
        durationMs: 1200,
        createdAt: TS,
      },
    ],
  }
}

function makeZip(
  tables: Record<string, unknown>,
  extraFiles: Record<string, Uint8Array> = {},
): Uint8Array {
  const payload = {
    version: BACKUP_VERSION,
    exportedAt: TS,
    tables,
  }
  return zipSync({
    'data.json': strToU8(JSON.stringify(payload)),
    ...extraFiles,
  })
}

describe('parseBackup', () => {
  it('parses and validates an unencrypted backup with all tables and blobs', async () => {
    const photoBytes = new Uint8Array([1, 2, 3, 4])
    const audioBytes = new Uint8Array([5, 6, 7])
    const zipBytes = makeZip(makeValidTables(), {
      'blob/photo/ph1': photoBytes,
      'blob/audio/au1': audioBytes,
    })

    const parsed = await parseBackup(zipBytes)
    expect(parsed.encrypted).toBe(false)
    expect(parsed.people).toHaveLength(2)
    expect(parsed.relationships).toHaveLength(1)
    expect(parsed.households).toHaveLength(1)
    expect(parsed.circles).toHaveLength(1)
    expect(parsed.lifeEvents).toHaveLength(1)
    expect(parsed.visits).toHaveLength(1)
    expect(parsed.reviewCards).toHaveLength(1)
    expect(parsed.meta).toEqual([{ key: 'meId', value: 'p2' }])
    expect(parsed.photos).toHaveLength(1)
    expect(parsed.photos[0].blob.type).toBe('image/webp')
    expect(new Uint8Array(await parsed.photos[0].blob.arrayBuffer())).toEqual(photoBytes)
    expect(parsed.audio).toHaveLength(1)
    expect(parsed.audio[0].blob.type).toBe('audio/webm')
    expect(new Uint8Array(await parsed.audio[0].blob.arrayBuffer())).toEqual(audioBytes)
  })

  it('round-trips an encrypted backup with the right passphrase', async () => {
    const zipBytes = makeZip(makeValidTables(), {
      'blob/photo/ph1': new Uint8Array([9, 8]),
      'blob/audio/au1': new Uint8Array([7, 6]),
    })
    const encrypted = await encryptBytes(zipBytes, 'secret-passphrase')

    const parsed = await parseBackup(encrypted, 'secret-passphrase')
    expect(parsed.encrypted).toBe(true)
    expect(parsed.people.map((p) => p.firstName)).toEqual(['Zara', 'Tariq'])
  })

  it('rejects encrypted backups without or with wrong passphrase', async () => {
    const zipBytes = makeZip(makeValidTables(), {
      'blob/photo/ph1': new Uint8Array([1]),
      'blob/audio/au1': new Uint8Array([2]),
    })
    const encrypted = await encryptBytes(zipBytes, 'correct')

    await expect(parseBackup(encrypted)).rejects.toThrow(/passphrase/i)
    await expect(parseBackup(encrypted, 'wrong')).rejects.toThrow(/passphrase/i)
  })

  it('rejects corrupt archives, missing data.json, and non-Apne payloads', async () => {
    await expect(parseBackup(new Uint8Array([1, 2, 3]))).rejects.toThrow(
      /could not read/i,
    )

    const noData = zipSync({ 'other.txt': strToU8('hi') })
    await expect(parseBackup(noData)).rejects.toThrow(/missing its data/i)

    const badJson = zipSync({ 'data.json': strToU8('{not-json') })
    await expect(parseBackup(badJson)).rejects.toThrow(/invalid json/i)

    const noPeople = zipSync({ 'data.json': strToU8(JSON.stringify({ tables: {} })) })
    await expect(parseBackup(noPeople)).rejects.toThrow(/does not look like an apne backup/i)
  })

  it('validates all table schemas with Zod', async () => {
    const cases: Array<[string, (t: ReturnType<typeof makeValidTables>) => void]> = [
      ['people', (t) => { t.people[0].firstName = '' }],
      ['relationships', (t) => { t.relationships[0].type = 'cousin' }],
      ['households', (t) => { t.households[0].name = '' }],
      ['circles', (t) => { t.circles[0].name = '' }],
      ['lifeEvents', (t) => { t.lifeEvents[0].personIds = [] }],
      ['visits', (t) => { t.visits[0].date = 'not-a-date' }],
      ['reviewCards', (t) => { t.reviewCards[0].ease = 0.5 }],
      ['meta', (t) => { t.meta[0].key = '' }],
      ['photos', (t) => { t.photos[0].width = 0 }],
      ['audio', (t) => { t.audio[0].durationMs = -10 }],
    ]

    for (const [_name, mutate] of cases) {
      const tables = makeValidTables()
      mutate(tables)
      const zipBytes = makeZip(tables, {
        'blob/photo/ph1': new Uint8Array([1]),
        'blob/audio/au1': new Uint8Array([2]),
      })
      await expect(parseBackup(zipBytes)).rejects.toThrow()
    }
  })

  it('throws a clear error when a declared photo or audio blob is missing from the zip', async () => {
    const missingPhotoZip = makeZip(makeValidTables(), {
      'blob/audio/au1': new Uint8Array([1, 2]),
    })
    await expect(parseBackup(missingPhotoZip)).rejects.toThrow(
      /missing photo blob for ph1/i,
    )

    const missingAudioZip = makeZip(makeValidTables(), {
      'blob/photo/ph1': new Uint8Array([1, 2]),
    })
    await expect(parseBackup(missingAudioZip)).rejects.toThrow(
      /missing audio blob for au1/i,
    )
  })
})
