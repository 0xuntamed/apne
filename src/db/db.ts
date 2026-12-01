import Dexie, { type Table } from 'dexie'
import type {
  Audio,
  Circle,
  Household,
  LifeEvent,
  Person,
  Photo,
  Relationship,
  ReviewCard,
  Visit,
} from '@/models'

/** Simple key/value store for app-level settings and bookkeeping. */
export interface MetaRow {
  key: string
  value: unknown
}

/**
 * The Apne database.
 *
 * Schema versioning: every change to a `stores()` call bumps the version
 * number and adds a new `this.version(n).stores({...})` block (plus an
 * `.upgrade()` when data needs reshaping). Dexie runs the chain in order, so
 * old installs migrate forward cleanly. We never edit a shipped version block.
 */
export class ApneDB extends Dexie {
  people!: Table<Person, string>
  relationships!: Table<Relationship, string>
  households!: Table<Household, string>
  circles!: Table<Circle, string>
  lifeEvents!: Table<LifeEvent, string>
  visits!: Table<Visit, string>
  reviewCards!: Table<ReviewCard, string>
  photos!: Table<Photo, string>
  audio!: Table<Audio, string>
  meta!: Table<MetaRow, string>

  constructor(name = 'apne') {
    super(name)

    // --- v1: initial schema -------------------------------------------------
    this.version(1).stores({
      // NB: `isMe` is a boolean and booleans are not valid IndexedDB keys, so
      // it is intentionally NOT indexed. The "me" person id lives in `meta`.
      people: 'id, lastMetAt',
      relationships: 'id, type, fromId, toId, [fromId+type], [toId+type]',
      households: 'id, *memberIds',
      circles: 'id, *memberIds',
      lifeEvents: 'id, *personIds, date, type',
      visits: 'id, date',
      reviewCards: 'id, personId, dueAt, kind, [personId+kind]',
      photos: 'id',
      audio: 'id',
      meta: 'key',
    })
  }
}

export const db = new ApneDB()

/** Wipe every table. Used by backup-import and by tests. */
export async function clearDatabase(database: ApneDB = db): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    await Promise.all(database.tables.map((t) => t.clear()))
  })
}
