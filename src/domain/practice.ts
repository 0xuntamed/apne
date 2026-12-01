import type { CardKind, Person } from '@/models'
import { describeRelation, type RelGraph } from './relationships'
import { partnerTerm } from './relationships/kinship'

/**
 * Practice cards are DERIVED from live data, never hand-authored. We decide
 * which (person, kind) cards should exist, and build the prompt/answer fresh at
 * review time so they never go stale when relationships change.
 */

export interface CardSpec {
  personId: string
  kind: CardKind
}

/** The set of cards that should exist for the current people/graph. */
export function neededCards(
  people: Person[],
  graph: RelGraph,
  meId: string,
): CardSpec[] {
  const specs: CardSpec[] = []
  for (const p of people) {
    if (p.id === meId) continue
    specs.push({ personId: p.id, kind: 'name-to-relation' })
    if (p.photoIds.length > 0) specs.push({ personId: p.id, kind: 'face-to-name' })
    if (graph.partnerIdsOf(p.id).length > 0)
      specs.push({ personId: p.id, kind: 'partner-of' })
    if (graph.childIdsOf(p.id).length > 0)
      specs.push({ personId: p.id, kind: 'children-of' })
  }
  return specs
}

export interface Prompt {
  kind: CardKind
  subject: Person
  question: string
  answer: string
  answerSub?: string
  photoId?: string
  /** True when the card can't be answered from current data (skip it). */
  empty: boolean
}

export interface DeriveDeps {
  graph: RelGraph
  peopleById: Map<string, Person>
  meId: string
}

const fullName = (p: Person) => `${p.firstName}${p.lastName ? ` ${p.lastName}` : ''}`

export function derivePrompt(spec: CardSpec, deps: DeriveDeps): Prompt | null {
  const { graph, peopleById, meId } = deps
  const subject = peopleById.get(spec.personId)
  if (!subject) return null

  const names = (ids: string[]) =>
    ids
      .map((id) => peopleById.get(id)?.firstName)
      .filter(Boolean)
      .join(', ')

  switch (spec.kind) {
    case 'name-to-relation': {
      const rel = describeRelation(graph, meId, subject.id, subject.relationOverride)
      return {
        kind: spec.kind,
        subject,
        question: `How is ${subject.firstName} related to you?`,
        answer: rel.label,
        answerSub: subject.addressAs ? `You call them “${subject.addressAs}”` : undefined,
        empty: false,
      }
    }
    case 'face-to-name': {
      const rel = describeRelation(graph, meId, subject.id, subject.relationOverride)
      return {
        kind: spec.kind,
        subject,
        question: 'Who is this?',
        answer: fullName(subject),
        answerSub: rel.label,
        photoId: subject.photoIds[0],
        empty: subject.photoIds.length === 0,
      }
    }
    case 'partner-of': {
      const partners = graph.partnerEntries(subject.id)
      const first = partners[0]
      const word = first
        ? partnerTerm(first.status, peopleById.get(first.id)?.gender)
        : 'partner'
      return {
        kind: spec.kind,
        subject,
        question: `Who is ${subject.firstName}’s ${word}?`,
        answer: names(partners.map((p) => p.id)) || '—',
        empty: partners.length === 0,
      }
    }
    case 'children-of': {
      const kids = graph.childIdsOf(subject.id)
      return {
        kind: spec.kind,
        subject,
        question: `Name ${subject.firstName}’s ${kids.length === 1 ? 'child' : 'children'}`,
        answer: names(kids) || '—',
        empty: kids.length === 0,
      }
    }
  }
}
