import { describe, expect, it } from 'vitest'
import { testFamily } from './demo.fixture'
import { asNote, describeReading, readNews, type Reading } from './news'

const { people, family } = testFamily()
const nameOf = (id: string) => family.peopleById.get(id)?.firstName ?? id
const ctx = { people, graph: family.graph }
const read = (t: string, more = {}) => readNews(t, { ...ctx, ...more })
const reading = (t: string): Reading => {
  const r = read(t)
  if (!('reading' in r)) throw new Error(`asked about "${r.ask.word}"`)
  return r.reading
}
const line = (t: string) => describeReading(reading(t), nameOf)

describe('readNews', () => {
  it.each([
    ['Sana had a girl, Inaya', 'Inaya is Sana and Yusuf’s baby girl.'],
    ['sana had a boy, zaid', 'Zaid is Sana and Yusuf’s baby boy.'],
    ['Sana and Yusuf have just had another baby boy called Zaid!', 'Zaid is Sana and Yusuf’s baby boy.'],
    ['Khala had a baby named Noor.', 'Noor is Shaheen and Javed’s baby.'],
    ['Sana had a girl, Inaya, last week', 'Inaya is Sana and Yusuf’s baby girl.'],
    ['Omar married Hira', 'Omar is married to Hira.'],
    ['Omar got married to Hira Malik last month', 'Omar is married to Hira.'],
    ['Omar and Hira got married', 'Omar is married to Hira.'],
    ['Hira and Omar got engaged', 'Omar is engaged to Hira.'],
    ['Omar is getting married to Hira', 'Omar is engaged to Hira.'],
    ['Omar moved to Berlin', 'Omar lives in Berlin now.'],
    ['Sana and Yusuf have moved to new york for work', 'Sana and Yusuf live in New York now.'],
    ['Karim passed away', 'Karim has passed away. Apne will keep them, but won’t ask you about them.'],
    ['Alia lost her first tooth', 'A note about Alia: “Alia lost her first tooth.”'],
    ['Alia and Rayan started school', 'A note about Alia and Rayan: “Alia and Rayan started school.”'],
    ['Alia’s school is closing', 'A note about Alia: “Alia’s school is closing.”'],
  ])('%s', (text, expected) => expect(line(text)).toBe(expected))

  it.each([
    ['Sana had a baby shower', 'other'],
    ['Sana had a baby girl', 'born'],
    ['Omar got married', 'married'],
    ['Omar is moving to Berlin', 'moved'],
    ['Omar got promoted', 'job'],
    ['Sana had a boy, Rayan', 'other'], // already her son: don't add him twice
  ])('%s stays a note (%s)', (text, type) => {
    expect(reading(text)).toMatchObject({ kind: 'note', type })
  })

  it('keeps a new partner’s surname', () => {
    expect(reading('Omar married Hira Malik')).toMatchObject({ partner: { name: 'Hira', lastName: 'Malik' } })
  })
  it('offers a new person when the partner’s name is already taken', () => {
    const r = read('Omar married Hafsa')
    expect(r).toMatchObject({ reading: { partner: { id: 'hafsa' } }, alt: { partner: { name: 'Hafsa' } } })
  })
  it('asks when a name fits two people, then uses the answer', () => {
    const two = [...people, { ...people[6], id: 'sana2', lastName: 'Malik' }]
    expect(read('Sana moved to Lahore', { people: two })).toEqual({
      ask: { word: 'sana', candidateIds: ['sana', 'sana2'] },
    })
    expect(read('Sana moved to Lahore', { people: two, picks: { sana: 'sana2' } })).toMatchObject({
      reading: { personIds: ['sana2'] },
    })
    expect(read('Sana Malik moved to Lahore', { people: two })).toMatchObject({
      reading: { personIds: ['sana2'] },
    })
  })
  it('asks who it is about when it knows nobody', () => {
    expect(read('Someone got a cat')).toEqual({ ask: { word: '', candidateIds: [] } })
    expect(read('Someone got a cat', { picks: { '': 'ali' } })).toMatchObject({
      reading: { kind: 'note', personIds: ['ali'] },
    })
  })
  it('can fall back to a note', () => {
    expect(asNote(reading('Omar moved to Berlin'))).toMatchObject({ kind: 'note', personIds: ['omar'], type: 'moved' })
  })
})
