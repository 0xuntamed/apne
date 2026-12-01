import { describe, expect, it } from 'vitest'
import type { Gender, PartnerStatus } from '@/models'
import { buildRelGraph, describeRelation } from './index'
import type { RelEdge, RelPerson } from './types'

/**
 * A three-generation family with partners, cousins, in-laws, half-siblings,
 * step-relations and a friend circle. Ids are the keys; genders are set only
 * where a relation word depends on them.
 */
const G: Record<string, Gender | undefined> = {
  gpa: 'male',
  gma: 'female',
  mgpa: 'male',
  mgma: 'female',
  dad: 'male',
  mom: 'female',
  stepmom: 'female',
  uncleP: 'male',
  uwifeP: 'female',
  auntP: 'female',
  uhusP: 'male',
  auntM: 'female',
  uhusM: 'male',
  uncleM: 'male',
  uwifeM: 'female',
  me: undefined,
  bro: 'male',
  sis: 'female',
  half: 'female',
  cousinP: 'male',
  cousinPwife: 'female',
  cousinM: 'female',
  cousinMson: 'male',
  cousinPkid: 'female',
  spouse: 'female',
  spdad: 'male',
  spmom: 'female',
  sbil: 'male',
  kid: 'female',
  grandkid: 'male',
  browife: 'female',
  niece: 'female',
  stepkid: 'female',
  friend1: 'male',
  friendwife: 'female',
  friendson: 'male',
  stranger: undefined,
}

const NAMES: Record<string, string> = { friend1: 'Ali' }

const people: RelPerson[] = Object.keys(G).map((id) => ({
  id,
  gender: G[id],
  firstName: NAMES[id] ?? id,
}))

const parent: [string, string][] = [
  ['gpa', 'dad'],
  ['gma', 'dad'],
  ['gpa', 'uncleP'],
  ['gma', 'uncleP'],
  ['gpa', 'auntP'],
  ['gma', 'auntP'],
  ['mgpa', 'mom'],
  ['mgma', 'mom'],
  ['mgpa', 'auntM'],
  ['mgma', 'auntM'],
  ['mgpa', 'uncleM'],
  ['mgma', 'uncleM'],
  ['dad', 'me'],
  ['mom', 'me'],
  ['dad', 'bro'],
  ['mom', 'bro'],
  ['dad', 'sis'],
  ['mom', 'sis'],
  ['dad', 'half'],
  ['stepmom', 'half'],
  ['uncleP', 'cousinP'],
  ['uwifeP', 'cousinP'],
  ['cousinP', 'cousinPkid'],
  ['cousinPwife', 'cousinPkid'],
  ['auntM', 'cousinM'],
  ['uhusM', 'cousinM'],
  ['auntM', 'cousinMson'],
  ['uhusM', 'cousinMson'],
  ['me', 'kid'],
  ['spouse', 'kid'],
  ['kid', 'grandkid'],
  ['bro', 'niece'],
  ['browife', 'niece'],
  ['spouse', 'stepkid'],
  ['spdad', 'spouse'],
  ['spmom', 'spouse'],
  ['spdad', 'sbil'],
  ['spmom', 'sbil'],
  ['friend1', 'friendson'],
  ['friendwife', 'friendson'],
]

const partner: [string, string, PartnerStatus][] = [
  ['gpa', 'gma', 'married'],
  ['mgpa', 'mgma', 'married'],
  ['dad', 'mom', 'married'],
  ['dad', 'stepmom', 'married'],
  ['uncleP', 'uwifeP', 'married'],
  ['auntP', 'uhusP', 'married'],
  ['auntM', 'uhusM', 'married'],
  ['uncleM', 'uwifeM', 'married'],
  ['cousinP', 'cousinPwife', 'married'],
  ['me', 'spouse', 'married'],
  ['bro', 'browife', 'married'],
  ['friend1', 'friendwife', 'married'],
]

const edges: RelEdge[] = [
  ...parent.map(([f, t]): RelEdge => ({ type: 'parent', fromId: f, toId: t })),
  ...partner.map(
    ([f, t, status]): RelEdge => ({ type: 'partner', fromId: f, toId: t, status }),
  ),
  { type: 'friend', fromId: 'me', toId: 'friend1' },
]

const graph = buildRelGraph(people, edges)
const rel = (id: string, override?: string) =>
  describeRelation(graph, 'me', id, override)

describe('direct family', () => {
  it('labels parents', () => {
    expect(rel('dad').label).toBe('Your father')
    expect(rel('mom').label).toBe('Your mother')
    expect(rel('dad').side).toBe('none')
  })

  it('labels full siblings', () => {
    expect(rel('bro')).toMatchObject({ label: 'Your brother', term: 'sibling' })
    expect(rel('sis').label).toBe('Your sister')
  })

  it('labels children and grandchildren', () => {
    expect(rel('kid').label).toBe('Your daughter')
    expect(rel('grandkid').label).toBe('Your grandson')
  })

  it('self is "You"', () => {
    expect(rel('me')).toMatchObject({ label: 'You', term: 'self' })
  })
})

describe('grandparents and maternal vs paternal', () => {
  it('tracks the paternal side', () => {
    expect(rel('gpa')).toMatchObject({
      label: 'Your grandfather',
      side: 'paternal',
    })
    expect(rel('uncleP')).toMatchObject({ label: 'Your uncle', side: 'paternal' })
  })

  it('tracks the maternal side', () => {
    expect(rel('mgma')).toMatchObject({
      label: 'Your grandmother',
      side: 'maternal',
    })
    expect(rel('auntM')).toMatchObject({ label: 'Your aunt', side: 'maternal' })
  })
})

describe('cousins', () => {
  it('first cousins carry a side', () => {
    expect(rel('cousinP')).toMatchObject({ label: 'Your cousin', side: 'paternal' })
    expect(rel('cousinM')).toMatchObject({ label: 'Your cousin', side: 'maternal' })
  })

  it("a cousin's child reads warmly, not as 'once removed'", () => {
    expect(rel('cousinPkid')).toMatchObject({
      label: "Your cousin's daughter",
      side: 'paternal',
      isBlood: true,
    })
  })

  it('exposes the descriptive chain', () => {
    // The spec example: "your mother's sister's son (cousin)".
    expect(rel('cousinMson').chain).toBe("Your mother's sister's son")
    expect(rel('cousinMson').term).toBe('cousin')
  })
})

describe('nieces and nephews', () => {
  it("labels a sibling's child", () => {
    expect(rel('niece')).toMatchObject({ label: 'Your niece', side: 'none' })
  })
})

describe('in-laws', () => {
  it('spouse', () => {
    expect(rel('spouse')).toMatchObject({ label: 'Your wife', term: 'wife' })
  })

  it("spouse's sibling is a sibling-in-law", () => {
    expect(rel('sbil')).toMatchObject({
      label: 'Your brother-in-law',
      term: 'sibling-in-law',
    })
  })

  it("sibling's spouse is a sibling-in-law", () => {
    expect(rel('browife').label).toBe('Your sister-in-law')
  })

  it('is never counted as blood', () => {
    expect(rel('spouse').isBlood).toBe(false)
    expect(rel('sbil').isBlood).toBe(false)
  })
})

describe('half and step relations', () => {
  it('detects a half-sibling and its side', () => {
    expect(rel('half')).toMatchObject({
      label: 'Your half-sister',
      term: 'half-sibling',
      side: 'paternal',
    })
  })

  it("a parent's new partner is a step-parent", () => {
    expect(rel('stepmom').label).toBe('Your step-mother')
  })

  it("a partner's child is a step-child", () => {
    expect(rel('stepkid').label).toBe('Your step-daughter')
  })
})

describe('friends and their people', () => {
  it('names the friend', () => {
    expect(rel('friend1')).toMatchObject({
      label: 'Your friend Ali',
      throughFriend: 'Ali',
    })
  })

  it("labels a friend's spouse", () => {
    expect(rel('friendwife')).toMatchObject({
      label: "Your friend Ali's wife",
      throughFriend: 'Ali',
    })
  })

  it("labels a friend's child", () => {
    expect(rel('friendson').label).toBe("Your friend Ali's son")
  })
})

describe('edge cases', () => {
  it('honours a manual override', () => {
    expect(rel('cousinP', 'My partner in crime').label).toBe('My partner in crime')
  })

  it('reports no link for an unreachable person', () => {
    expect(rel('stranger')).toMatchObject({
      label: 'No known link',
      side: 'unknown',
    })
  })

  it('falls back to a chain for unusual paths', () => {
    // spouse's sibling's child — no single kinship word, so a chain.
    const g2 = buildRelGraph(
      [
        { id: 'me' },
        { id: 'sp', gender: 'female' },
        { id: 'spb', gender: 'male' },
        { id: 'child', gender: 'male' },
        { id: 'p', gender: 'male' },
      ],
      [
        { type: 'partner', fromId: 'me', toId: 'sp', status: 'married' },
        { type: 'parent', fromId: 'p', toId: 'sp' },
        { type: 'parent', fromId: 'p', toId: 'spb' },
        { type: 'parent', fromId: 'spb', toId: 'child' },
      ],
    )
    expect(describeRelation(g2, 'me', 'child').chain).toBe(
      "Your wife's brother's son",
    )
  })
})

describe('missing links', () => {
  it('uses an explicit sibling edge when parents are unknown', () => {
    const g2 = buildRelGraph(
      [
        { id: 'a' },
        { id: 'b', gender: 'male' },
      ],
      [{ type: 'sibling', fromId: 'a', toId: 'b' }],
    )
    expect(describeRelation(g2, 'a', 'b')).toMatchObject({
      label: 'Your brother',
      term: 'sibling',
      isBlood: true,
    })
  })

  it('reports no link when the connecting person is absent', () => {
    // We know a grandparent and a cousin, but the linking uncle is not recorded.
    const g2 = buildRelGraph(
      [{ id: 'me' }, { id: 'dad' }, { id: 'gp' }, { id: 'cousin' }],
      [
        { type: 'parent', fromId: 'dad', toId: 'me' },
        { type: 'parent', fromId: 'gp', toId: 'dad' },
        // gp -> uncle -> cousin would connect them, but uncle is missing.
      ],
    )
    expect(describeRelation(g2, 'me', 'cousin').label).toBe('No known link')
  })

  it('reports an unknown side when a linking parent has no gender', () => {
    const g2 = buildRelGraph(
      [{ id: 'me' }, { id: 'p' }, { id: 'gp', gender: 'male' }],
      [
        { type: 'parent', fromId: 'p', toId: 'me' },
        { type: 'parent', fromId: 'gp', toId: 'p' },
      ],
    )
    expect(describeRelation(g2, 'me', 'gp')).toMatchObject({
      label: 'Your grandfather',
      side: 'unknown',
    })
  })
})
