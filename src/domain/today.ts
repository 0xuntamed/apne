import type { Person, ReviewCard } from '@/models'
import { today as dayOf } from '@/models'
import { clueFor, isChild, type Family } from './wording'

/** People you could never forget: your parents, partner, children, siblings. */
function tooClose(p: Person, f: Family): boolean {
  const path = f.relationOf(p.id)?.path
  return path?.length === 1 && path[0].via !== 'friend'
}

/** Whether today's one person has already been answered. */
export function doneToday(cards: ReviewCard[], today: string): boolean {
  return cards.some(
    (c) =>
      c.kind === 'clue-to-name' &&
      c.lastReviewedAt !== undefined &&
      dayOf(new Date(c.lastReviewedAt)) === today,
  )
}

/**
 * The one person for an ordinary day. Names you are due to see again come
 * first, then people you've never been asked about: those you haven't met,
 * then children, then everyone else.
 */
export function personForToday(
  people: Person[],
  cards: ReviewCard[],
  f: Family,
  today: string,
): Person | undefined {
  const cardOf = new Map(
    cards.filter((c) => c.kind === 'clue-to-name').map((c) => [c.personId, c]),
  )
  const able = people.filter(
    (p) => !p.isMe && !p.passed && !tooClose(p, f) && clueFor(p, f, today),
  )

  const due = able
    .filter((p) => (cardOf.get(p.id)?.dueAt ?? '9999') <= today)
    .sort((a, b) => cardOf.get(a.id)!.dueAt.localeCompare(cardOf.get(b.id)!.dueAt))
  if (due.length) return due[0]

  const rank = (p: Person) => (!p.lastMetAt ? 0 : isChild(p, today) ? 1 : 2)
  return able
    .filter((p) => !cardOf.has(p.id))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.createdAt - b.createdAt ||
        a.firstName.localeCompare(b.firstName),
    )[0]
}
