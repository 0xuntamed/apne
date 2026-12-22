import { describe, expect, it } from 'vitest'
import { testFamily } from './demo.fixture'
import { ageWords, clueFor, familySentences, gapWords, growth, plain, whoIs } from './wording'

const ON = '2026-12-25'
const { family } = testFamily()
const p = (id: string) => family.peopleById.get(id)!
const who = (id: string) => plain(whoIs(p(id), family, ON))

describe('whoIs', () => {
  it.each([
    ['rukhsana', 'Your mother'],
    ['karim', 'Your grandfather'],
    ['shaheen', 'Your mother’s sister'],
    ['javed', 'Shaheen’s husband'],
    ['sana', 'Your cousin, Shaheen and Javed’s daughter'],
    ['yusuf', 'Sana’s husband'],
    ['alia', 'Sana and Yusuf’s daughter'],
    ['rayan', 'Sana and Yusuf’s baby boy'],
    ['ali', 'Your friend'],
    ['hafsa', 'Ali’s wife'],
  ])('%s is %s', (id, words) => expect(who(id)).toBe(words))

  it('never gives the name away in a clue', () => {
    for (const person of family.peopleById.values()) {
      if (person.isMe) continue
      const words = clueFor(person, family, ON).split(/[^\p{L}]+/u)
      expect(words).not.toContain(person.firstName)
    }
  })
  it('uses your own wording when you set one', () => {
    expect(plain(whoIs({ ...p('sana'), relationOverride: 'like a sister' }, family, ON))).toBe('Like a sister')
  })
})

describe('clueFor', () => {
  it('says how a child has grown and who is new', () => {
    expect(clueFor(p('alia'), family, ON)).toBe('Sana and Yusuf’s daughter. She was 3, now 5.')
    expect(clueFor(p('rayan'), family, ON)).toBe(
      'Sana and Yusuf’s baby boy. Eleven weeks old. You haven’t met him yet.',
    )
  })
  it('adds detail for a friend, and stays silent with nothing to go on', () => {
    expect(clueFor(p('ali'), family, ON)).toBe('Your friend. In London.')
    expect(clueFor({ ...p('ali'), city: undefined }, family, ON)).toBe('')
  })
})

describe('age and time', () => {
  it('words ages by size', () => {
    const at = (date: string) => ageWords({ kind: 'date', date }, ON)
    expect(at('2026-12-22')).toBe('just born')
    expect(at('2026-12-17')).toBe('one week old')
    expect(at('2025-09-20')).toBe('15 months old')
    expect(at('2021-05-20')).toBe('5')
    expect(at('2027-01-01')).toBeNull()
    expect(ageWords({ kind: 'year', year: 1999 }, ON)).toBe('about 27')
    expect(ageWords({ kind: 'approx', approxAge: 0, asOf: ON }, ON)).toBe('a baby')
  })
  it('does not compare ages for adults', () => expect(growth(p('sana'), ON)).toBe(''))
  it('words gaps', () => {
    expect(gapWords('2024-12-20', ON)).toBe('two years')
    expect(gapWords('2025-10-01', ON)).toBe('over a year')
    expect(gapWords('2026-07-20', ON)).toBe('five months')
    expect(gapWords('2026-12-01', ON)).toBe('three weeks')
  })
})

describe('familySentences', () => {
  it('names only people not already mentioned', () => {
    const say = (id: string) => familySentences(p(id), family, ON).map(plain)
    expect(say('alia')).toEqual(['Her brother is Rayan.'])
    expect(say('shaheen')).toEqual([
      'Married to Javed.', 'Her children are Sana and Omar.', 'Her father is Karim.', 'Her sister is Rukhsana.',
    ])
  })
})
