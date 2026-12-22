import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useData } from '@/app/dataContext'
import { useToday } from '@/app/useToday'
import { useVisitHomes } from '@/app/useVisit'
import { Face } from '@/components/Face'
import { HiddenName } from '@/components/HiddenName'
import { Page } from '@/components/Page'
import { Quiet, QuietLink, SubHeading } from '@/components/ui'
import { repo } from '@/db'
import { newsSince, type Listed } from '@/domain/homes'
import { visitLabel } from '@/domain/moment'
import { cap, count, gapWords, reminder } from '@/domain/wording'
import { daysUntil, whenWords } from '@/lib/date'
import type { LifeEvent, Visit } from '@/models'

/** The night before: everyone you'll meet, home by home, names covered. */
export function EveScreen({ visit, back }: { visit: Visit; back?: boolean }) {
  const now = useToday()
  const { groups, all } = useVisitHomes(visit)
  const events = useLiveQuery(() => repo.lifeEvents.listLifeEvents(), [])
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set())

  const toggle = (id: string) => {
    const next = new Set(shown)
    if (!next.delete(id)) next.add(id)
    setShown(next)
  }
  const lastSeen = all.map((p) => p.lastMetAt).filter((d): d is string => Boolean(d)).sort().pop()
  const longAgo = lastSeen && daysUntil(now, lastSeen) >= 28
  const allShown = all.length > 0 && all.every((p) => shown.has(p.id))

  return (
    <Page
      ground="eve"
      back={back && '/visits'}
      corner={<QuietLink to={`/visit/${visit.id}/edit`}>Change</QuietLink>}
      title={`${visitLabel(visit)}, ${whenWords(visit.date, now)}`}
      foot={
        all.length === 0 ? undefined : allShown ? (
          <>
            <span>That’s {all.length === 1 ? 'everyone' : `all ${count(all.length)}`}.</span>
            <Quiet onClick={() => setShown(new Set())}>Cover them again</Quiet>
          </>
        ) : (
          <>
            <span className="text-soft">Try each name, then tap the line.</span>
            {!back && <QuietLink to="/everyone">Everyone</QuietLink>}
          </>
        )
      }
    >
      {longAgo && (
        <p className="mt-2 text-soft">
          It’s been {gapWords(lastSeen, now)} since you saw any of them.
        </p>
      )}
      {all.length === 0 && (
        <p className="mt-6 text-[1.3rem] leading-snug">
          Nobody is on this visit yet. Choose Change to say whose home you’re going to.
        </p>
      )}
      {groups.map((g) => (
        <section key={g.household?.id ?? g.title}>
          <SubHeading>{g.title}</SubHeading>
          <ul>
            {g.people.map((x) => (
              <PersonLine
                key={x.person.id}
                listed={x}
                events={events ?? []}
                shown={shown.has(x.person.id)}
                onToggle={() => toggle(x.person.id)}
              />
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}

function PersonLine({
  listed: { person, near },
  events,
  shown,
  onToggle,
}: {
  listed: Listed
  events: LifeEvent[]
  shown: boolean
  onToggle: () => void
}) {
  const { graph } = useData()
  const now = useToday()
  // Anything that could give the name away waits until you've looked.
  const more = shown
    ? [
        person.pronunciation && `Say ${person.pronunciation}.`,
        person.memoryHook,
        ...newsSince(person, events, graph).map((e) => e.note),
      ].filter(Boolean)
    : []
  return (
    <li className="flex gap-4 border-t border-line py-3">
      <div className="min-w-0 flex-1">
        <HiddenName name={person.firstName} shown={shown} onToggle={onToggle} />
        <p className="mt-0.5 text-soft">
          {[near && `${cap(near)}.`, reminder(person, now)].filter(Boolean).join(' ')}
        </p>
        {more.map((line, i) => (
          <p key={i} className="fade mt-1">
            {line}
          </p>
        ))}
      </div>
      <Face person={person} />
    </li>
  )
}
