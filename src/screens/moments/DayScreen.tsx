import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useData } from '@/app/dataContext'
import { useToday } from '@/app/useToday'
import { Face } from '@/components/Face'
import { HiddenName } from '@/components/HiddenName'
import { Page } from '@/components/Page'
import { Quiet, QuietLink } from '@/components/ui'
import { getMeta, META, repo } from '@/db'
import { nextVisit, visitLabel } from '@/domain/moment'
import { doneToday, personForToday } from '@/domain/today'
import { clueFor } from '@/domain/wording'
import { whenWords } from '@/lib/date'
import type { Visit } from '@/models'

/** An ordinary day: one person, then nothing. */
export function DayScreen({ visits }: { visits: Visit[] }) {
  const data = useData()
  const now = useToday()
  const [shownId, setShownId] = useState<string>()
  const state = useLiveQuery(async () => ({
    cards: await repo.reviewCards.allCards(),
    off: Boolean(await getMeta<boolean>(META.dailyOff)),
  }), [])

  const visit = nextVisit(visits, now)
  const corner = visit ? (
    <QuietLink to={`/visit/${visit.id}`}>
      {visitLabel(visit)} {whenWords(visit.date, now)}
    </QuietLink>
  ) : (
    <QuietLink to="/visit/new">Plan a visit</QuietLink>
  )
  const weekday = new Date(`${now}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long' })

  const alone = data.people.every((p) => p.isMe)
  const done = state && doneToday(state.cards, now)
  const person =
    state && !state.off && !done ? personForToday(data.people, state.cards, data, now) : undefined
  const shown = person !== undefined && shownId === person.id

  return (
    <Page
      foot={
        <>
          <QuietLink to="/news">Heard some news?</QuietLink>
          <QuietLink to="/everyone">Everyone</QuietLink>
        </>
      }
    >
      <div className="-mt-2 flex min-h-11 items-center justify-between gap-4">
        <p className="text-soft">{weekday}</p>
        {!alone && corner}
      </div>
      <div className="my-auto py-8">
        {alone ? (
          <>
            <p className="text-[1.3rem] leading-snug">
              Start with someone whose name you always have to look up.
            </p>
            <QuietLink to="/add" className="mt-3">
              Add someone
            </QuietLink>
          </>
        ) : person ? (
          <>
            <Face person={person} size="lg" className="mb-7" />
            <p className="mb-4 text-[1.3rem] leading-snug">{clueFor(person, data, now)}</p>
            <HiddenName
              big
              name={person.firstName}
              shown={shown}
              onToggle={() => setShownId(shown ? undefined : person.id)}
            />
            {shown ? (
              <>
                {person.memoryHook && <p className="mt-3 text-soft">{person.memoryHook}</p>}
                <div className="mt-4 flex gap-7">
                  <Quiet onClick={() => void repo.reviewCards.answer(person.id, true, now)}>
                    I knew it
                  </Quiet>
                  <Quiet onClick={() => void repo.reviewCards.answer(person.id, false, now)}>
                    Not quite
                  </Quiet>
                </div>
              </>
            ) : (
              <p className="mt-4 text-soft">Tap the line for the name.</p>
            )}
          </>
        ) : (
          state && (
            <p className="text-[1.3rem] leading-snug">
              {done ? 'That’s all for today.' : 'Nothing today.'}
            </p>
          )
        )}
      </div>
    </Page>
  )
}
