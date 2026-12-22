import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { testFamily } from '@/domain/demo.fixture'
import { readNews } from '@/domain/news'
import { newId } from '@/models'
import { ApneDB } from '../db'
import { getMeId } from '../meta'
import { seedDemoData } from '../seed'
import { moveHome } from './groups'
import { keepNews, undoNews } from './news'
import { createMe } from './people'
import { answer, allCards } from './reviewCards'
import { closeVisit, createVisit, setSeen } from './visits'

const TODAY = '2026-12-26'
let db: ApneDB

beforeEach(async () => {
  db = new ApneDB(`test-${newId()}`)
  const { people, relationships, households } = testFamily()
  await db.people.bulkAdd(people)
  await db.relationships.bulkAdd(relationships)
  await db.households.bulkAdd(households)
})
afterEach(() => db.delete())

const everything = async () => ({
  people: (await db.people.toArray()).map((p) => ({ ...p, updatedAt: 0 })),
  relationships: await db.relationships.toArray(),
  households: await db.households.toArray(),
  lifeEvents: await db.lifeEvents.toArray(),
})

async function tell(text: string) {
  const { family, people } = testFamily()
  const r = readNews(text, { people, graph: family.graph })
  if (!('reading' in r)) throw new Error('unclear')
  return keepNews(r.reading, TODAY, db)
}

describe('keepNews', () => {
  it('adds a baby to both parents and to their home', async () => {
    const { newPersonId } = await tell('Sana had a girl, Inaya')
    const baby = await db.people.get(newPersonId!)
    expect(baby).toMatchObject({ firstName: 'Inaya', gender: 'female' })
    expect(baby?.lastMetAt).toBeUndefined()
    const parents = await db.relationships.where({ toId: newPersonId!, type: 'parent' }).toArray()
    expect(parents.map((p) => p.fromId).sort()).toEqual(['sana', 'yusuf'])
    expect((await db.households.get('sana'))?.memberIds).toContain(newPersonId)
  })
  it('turns an engagement into a marriage without a second link', async () => {
    await db.relationships.update((await db.relationships.where({ toId: 'javed', type: 'partner' }).first())!.id, { status: 'engaged' })
    const count = await db.relationships.count()
    await tell('Shaheen married Javed')
    expect(await db.relationships.count()).toBe(count)
    expect(await db.relationships.where({ type: 'partner' }).filter((r) => r.status === 'engaged').count()).toBe(0)
  })
  it.each([
    'Sana had a girl, Inaya', 'Omar married Hira', 'Shaheen married Javed',
    'Omar moved to Berlin', 'Karim passed away', 'Alia lost a tooth',
  ])('can take back "%s" completely', async (text) => {
    const before = await everything()
    const kept = await tell(text)
    expect(await everything()).not.toEqual(before)
    await undoNews(kept, db)
    expect(await everything()).toEqual(before)
  })
})

describe('closeVisit', () => {
  const plan = (more = {}) =>
    createVisit({ title: 'Trip', date: '2026-12-24', householdIds: ['sana'], personIds: [], ...more }, db)
  const met = async (id: string) => (await db.people.get(id))?.lastMetAt

  it('updates only the people you saw', async () => {
    const v = await plan()
    await setSeen(v.id, ['sana', 'rayan'], db)
    await closeVisit(v.id, TODAY, db)
    expect(await met('sana')).toBe('2026-12-24')
    expect(await met('rayan')).toBe('2026-12-24')
    expect(await met('yusuf')).toBe('2024-12-20')
    expect((await db.visits.get(v.id))?.closedAt).toBeTypeOf('number')
  })
  it('puts the old day back when you correct who you saw', async () => {
    const v = await plan()
    await setSeen(v.id, ['sana', 'rayan'], db)
    await closeVisit(v.id, TODAY, db)
    await setSeen(v.id, ['yusuf'], db)
    await closeVisit(v.id, TODAY, db)
    expect(await met('sana')).toBe('2024-12-20')
    expect(await met('rayan')).toBeUndefined()
    expect(await met('yusuf')).toBe('2026-12-24')
  })
  it('uses today when you leave a long stay early, and never moves a date back', async () => {
    const v = await plan({ endDate: '2027-01-05' })
    await db.people.update('yusuf', { lastMetAt: '2026-12-31' })
    await setSeen(v.id, ['sana', 'yusuf'], db)
    await closeVisit(v.id, TODAY, db)
    expect(await met('sana')).toBe(TODAY)
    expect(await met('yusuf')).toBe('2026-12-31')
  })
})

describe('everything else', () => {
  it('spaces out names you know and brings back ones you missed tomorrow', async () => {
    await answer('omar', false, TODAY, db)
    await answer('sana', true, TODAY, db)
    await answer('sana', true, '2026-12-27', db)
    const due = Object.fromEntries((await allCards(db)).map((c) => [c.personId, c.dueAt]))
    expect(due).toEqual({ omar: '2026-12-27', sana: '2027-01-02' })
  })
  it('moves someone between homes', async () => {
    await moveHome('omar', 'khala', 'sana', db)
    expect((await db.households.get('khala'))?.memberIds).not.toContain('omar')
    expect((await db.households.get('sana'))?.memberIds).toContain('omar')
  })
  it('starts empty with you, or with the demo family and a visit', async () => {
    await db.people.clear()
    const me = await createMe(' Thara ', db)
    expect(me).toMatchObject({ firstName: 'Thara', isMe: true })
    expect(await getMeId(db)).toBe(me.id)
    await seedDemoData(db)
    expect((await db.visits.toArray())[0].householdIds).toHaveLength(2)
  })
})
