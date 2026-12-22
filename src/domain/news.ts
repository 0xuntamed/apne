import type { Gender, LifeEventType, PartnerStatus, Person } from '@/models'
import type { RelGraph } from './relationships'
import { cap, joinWords, pronouns } from './wording'

/**
 * Reads one sentence of family news ("Sana had a girl, Inaya") with plain rules.
 * It runs on the device, never guesses silently, and falls back to a note: the
 * screen always shows what was understood before anything is saved.
 */

export type Reading =
  | { kind: 'baby'; parentIds: string[]; name: string; gender?: Gender; text: string }
  | {
      kind: 'wed'
      personId: string
      /** An existing person's id, or the name of someone new. */
      partner: { id: string } | { name: string; lastName?: string }
      status: PartnerStatus
      text: string
    }
  | { kind: 'move'; personIds: string[]; city: string; text: string }
  | { kind: 'passed'; personId: string; text: string }
  | { kind: 'note'; personIds: string[]; type: LifeEventType; text: string }

export type ReadResult =
  /** `alt` is a second meaning worth offering, such as a different person with the same name. */
  | { reading: Reading; alt?: Reading }
  /** The name fits several people, or nobody. An empty list means "anyone". */
  | { ask: { word: string; candidateIds: string[] } }

export interface NewsContext {
  people: Person[]
  graph?: RelGraph
  /** Answers already given to an `ask`, keyed by its word. */
  picks?: Record<string, string>
}

const low = (s: string) => s.toLocaleLowerCase()
const WORD = String.raw`\p{L}[\p{L}\p{M}'’-]*`
const FILLER = String.raw`(?:(?:has|have|just|recently|sadly|finally|also) )*`
const re = (s: string) => new RegExp(s, 'iu')

const PASSED = re(`^(.+?) ${FILLER}(?:passed away|passed on|died)(?: .*)?$`)
const BABY = re(
  `^(.+?) ${FILLER}(?:had|welcomed|gave birth to) (?:(?:a|an|another|their|her|his|new|little|first|second|third|fourth|baby) )*(boy|girl|son|daughter|baby|child)\\b(.*)$`,
)
const WED = re(
  `^(.+?) ${FILLER}(?:(?:got|is|are|were|was) )?(married|engaged|getting married)(?: to)?(?: (.+))?$`,
)
const MOVED = re(`^(.+?) ${FILLER}(?:moved|shifted) to (.+)$`)

/** Every way you might write someone's name. */
function keysOf(p: Person): string[] {
  return [
    p.firstName,
    p.nickname,
    p.addressAs,
    p.lastName && `${p.firstName} ${p.lastName}`,
    p.addressAs && `${p.firstName} ${p.addressAs}`,
  ]
    .filter((k): k is string => Boolean(k))
    .map(low)
}

export function readNews(input: string, ctx: NewsContext): ReadResult {
  const text = input.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '')
  const picks = ctx.picks ?? {}

  const byKey = new Map<string, string[]>()
  for (const p of ctx.people) {
    if (p.isMe) continue
    for (const k of new Set(keysOf(p))) byKey.set(k, [...(byKey.get(k) ?? []), p.id])
  }

  type Found = { word: string; ids: string[] }
  const find = (chunk: string): Found => {
    const word = low(chunk.trim().replace(/^my /i, ''))
    return { word, ids: picks[word] ? [picks[word]] : (byKey.get(word) ?? []) }
  }
  const subjects = (s: string) => s.split(/\s*,\s*|\s+(?:and|&)\s+/).filter(Boolean).map(find)
  const ambiguous = (found: Found[]): ReadResult | undefined => {
    const f = found.find((x) => x.ids.length > 1)
    return f && { ask: { word: f.word, candidateIds: f.ids } }
  }

  let m: RegExpMatchArray | null

  if ((m = text.match(PASSED))) {
    const who = subjects(m[1])
    const ask = ambiguous(who)
    if (ask) return ask
    if (who.length === 1 && who[0].ids.length)
      return { reading: { kind: 'passed', personId: who[0].ids[0], text } }
  }

  if ((m = text.match(BABY))) {
    const who = subjects(m[1])
    const name = babyName(m[3])
    const ask = ambiguous(who)
    if (ask) return ask
    if (name && who.length <= 2 && who.every((w) => w.ids.length === 1)) {
      const said = who.map((w) => w.ids[0])
      const parentIds = said.length === 1 ? withPartner(said[0], ctx.graph) : said
      const already = parentIds
        .flatMap((id) => ctx.graph?.childIdsOf(id) ?? [])
        .some((id) => low(ctx.people.find((p) => p.id === id)?.firstName ?? '') === low(name))
      if (!already) {
        const gender = /boy|son/i.test(m[2]) ? 'male' : /girl|daughter/i.test(m[2]) ? 'female' : undefined
        return { reading: { kind: 'baby', parentIds, name, gender, text } }
      }
    }
  }

  if ((m = text.match(WED))) {
    const status: PartnerStatus = low(m[2]) === 'married' ? 'married' : 'engaged'
    // "Omar married Hira" and "Omar and Hira got married" mean the same.
    const other = m[3] ? leadingName(m[3]) : undefined
    const pair = other ? [...subjects(m[1]), find(other)] : subjects(m[1])
    if (pair.length === 2) {
      const [a, b] = pair[0].ids.length ? pair : [pair[1], pair[0]]
      const ask = ambiguous([a])
      if (ask) return ask
      if (a.ids.length === 1) {
        // Keep the capitals the person typed.
        const at = low(text).indexOf(b.word)
        const [first, ...rest] = (at >= 0 ? text.slice(at, at + b.word.length) : b.word).split(' ')
        const someoneNew: Reading = {
          kind: 'wed',
          personId: a.ids[0],
          partner: { name: cap(first), lastName: rest.map(cap).join(' ') || undefined },
          status,
          text,
        }
        if (b.ids.length > 1) {
          const askB = ambiguous([b])
          if (askB) return askB
        }
        if (b.ids.length === 1 && b.ids[0] !== a.ids[0])
          return { reading: { ...someoneNew, partner: { id: b.ids[0] } }, alt: someoneNew }
        if (b.ids.length === 0) return { reading: someoneNew }
      }
    }
  }

  if ((m = text.match(MOVED))) {
    const who = subjects(m[1])
    const ask = ambiguous(who)
    if (ask) return ask
    const city = m[2].split(/,| (?:for|last|in|with|this|next|because|to|from|after|and)\b/i)[0].trim()
    if (city && who.every((w) => w.ids.length === 1))
      return {
        reading: {
          kind: 'move',
          personIds: who.map((w) => w.ids[0]),
          city: city.split(' ').map(cap).join(' '),
          text,
        },
      }
  }

  // Anything else is a note about whoever it mentions.
  const mentioned = mentions(text, find)
  const ask = ambiguous(mentioned)
  if (ask) return ask
  const ids = [...new Set(mentioned.map((f) => f.ids[0]))]
  if (ids.length) return { reading: noteOf(ids, text) }
  if (picks['']) return { reading: noteOf([picks['']], text) }
  return { ask: { word: '', candidateIds: [] } }
}

/** Keep the sentence as a plain note, about the people the reading was about. */
export function asNote(r: Reading): Reading {
  const ids =
    r.kind === 'baby' ? r.parentIds
    : r.kind === 'wed' || r.kind === 'passed' ? [r.personId]
    : r.personIds
  return noteOf(ids, r.text)
}

function noteOf(personIds: string[], text: string): Reading {
  const type: LifeEventType =
    /\bhad (a |an |another )?(baby |little )*(boy|girl|baby|son|daughter)$|\btwins\b/i.test(text) ? 'born'
    : /\b(married|engaged|wedding)\b/i.test(text) ? 'married'
    : /\b(school|university|college|graduat\w*|degree|exam\w*)\b/i.test(text) ? 'school'
    : /\b(job|promot\w*|retired|hired|working)\b/i.test(text) ? 'job'
    : /\b(moving|moved|shifted)\b/i.test(text) ? 'moved'
    : 'other'
  return { kind: 'note', personIds, type, text }
}

/** What Apne understood, in one line. */
export function describeReading(r: Reading, nameOf: (id: string) => string, person?: Person): string {
  const names = (ids: string[]) => joinWords(ids.map(nameOf))
  switch (r.kind) {
    case 'baby': {
      const word = r.gender === 'male' ? 'baby boy' : r.gender === 'female' ? 'baby girl' : 'baby'
      return `${r.name} is ${names(r.parentIds)}’s ${word}.`
    }
    case 'wed': {
      const partner = 'id' in r.partner ? nameOf(r.partner.id) : r.partner.name
      return `${nameOf(r.personId)} is ${r.status === 'married' ? 'married' : 'engaged'} to ${partner}.`
    }
    case 'move':
      return `${names(r.personIds)} ${r.personIds.length > 1 ? 'live' : 'lives'} in ${r.city} now.`
    case 'passed': {
      const them = person ? pronouns(person).them : 'them'
      return `${nameOf(r.personId)} has passed away. Apne will keep ${them}, but won’t ask you about ${them}.`
    }
    case 'note':
      return `A note about ${names(r.personIds)}: “${cap(r.text)}.”`
  }
}

/** The one current partner is taken as the other parent; the screen says so. */
function withPartner(id: string, graph?: RelGraph): string[] {
  const current = graph?.partnerEntries(id).filter((e) => e.status !== 'separated') ?? []
  return current.length === 1 ? [id, current[0].id] : [id]
}

/** ", Inaya", " named Inaya", " Inaya last week". Not the "shower" in "baby shower". */
function babyName(rest: string): string | undefined {
  const named = rest.match(re(`^[,:]? (?:who is )?(?:named|called) (${WORD})`))
  if (named) return cap(named[1])
  const capital = rest.match(new RegExp(`^[,:]? (\\p{Lu}[\\p{L}\\p{M}'’-]*)`, 'u'))
  if (capital) return capital[1]
  const only = rest.match(re(`^[,:] (${WORD})$`))
  return only ? cap(only[1]) : undefined
}

/** "Hira Malik last week" -> "Hira Malik". A single lower-case word is fine too. */
function leadingName(s: string): string | undefined {
  const caps = s.match(/^\p{Lu}[\p{L}\p{M}'’-]*(?: \p{Lu}[\p{L}\p{M}'’-]*)?/u)
  if (caps) return caps[0]
  return re(`^${WORD}$`).test(s) ? s : undefined
}

function mentions(
  text: string,
  find: (chunk: string) => { word: string; ids: string[] },
): { word: string; ids: string[] }[] {
  // "Zoya’s" mentions Zoya.
  const words = text.split(/[^\p{L}\p{M}'’-]+/u).filter(Boolean).map((w) => w.replace(/['’]s$/i, ''))
  const out: { word: string; ids: string[] }[] = []
  for (let i = 0; i < words.length; i++) {
    const two = i + 1 < words.length ? find(`${words[i]} ${words[i + 1]}`) : undefined
    if (two?.ids.length) {
      out.push(two)
      i++
      continue
    }
    const one = find(words[i])
    if (one.ids.length) out.push(one)
  }
  return out
}
