import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useSubmit } from '@/app/useSubmit'
import { useToday } from '@/app/useToday'
import { useVisitHomes } from '@/app/useVisit'
import { NewsBox } from '@/components/NewsBox'
import { Page } from '@/components/Page'
import { Problem, Quiet, QuietLink, Solid, SubHeading } from '@/components/ui'
import { META, repo, setMeta } from '@/db'
import { count, joinWords } from '@/domain/wording'
import type { Visit } from '@/models'

/** The way home: who you saw, anything new, done. */
export function WayHomeScreen({ visit }: { visit: Visit }) {
  const navigate = useNavigate()
  const { peopleById } = useData()
  const now = useToday()
  const { groups, all } = useVisitHomes(visit)
  const [step, setStep] = useState<'who' | 'news' | 'done'>('who')
  const [told, setTold] = useState(0)
  const { busy, error, run } = useSubmit()

  const seenIds = visit.seenIds ?? []
  const seen = all.filter((p) => seenIds.includes(p.id))
  const save = (ids: string[]) => repo.visits.setSeen(visit.id, ids)
  const toggle = (id: string) =>
    void run(() => save(seenIds.includes(id) ? seenIds.filter((x) => x !== id) : [...seenIds, id]))

  if (step === 'who') {
    return (
      <Page
        ground="home"
        title="Who did you see?"
        foot={
          <>
            <Quiet onClick={() => void run(async () => {
              await setMeta(META.notNow, now)
              navigate('/', { replace: true })
            })}>
              Not now
            </Quiet>
            <Quiet onClick={() => void run(async () => {
              await save([])
              await repo.visits.closeVisit(visit.id, now)
              navigate('/', { replace: true })
            })}>
              It didn’t happen
            </Quiet>
          </>
        }
      >
        {groups.map((g) => (
          <section key={g.household?.id ?? g.title}>
            <SubHeading>{g.title}</SubHeading>
            {g.people.map(({ person }) => {
              const on = seenIds.includes(person.id)
              return (
                <button
                  key={person.id}
                  type="button"
                  className="row"
                  aria-pressed={on}
                  onClick={() => toggle(person.id)}
                >
                  <span className={`text-[1.6rem] leading-tight ${on ? 'font-medium' : 'text-soft'}`}>
                    {person.firstName}
                  </span>
                  <span className="text-[15px] text-soft">{on ? 'Seen' : ''}</span>
                </button>
              )
            })}
          </section>
        ))}
        <Problem>{error}</Problem>
        <div className="mt-7">
          {seen.length === 0 ? (
            <Solid
              disabled={busy}
              onClick={() => void run(async () => {
                await save(all.map((p) => p.id))
                setStep('news')
              })}
            >
              I saw everyone
            </Solid>
          ) : (
            <Solid onClick={() => setStep('news')}>
              {seen.length === all.length ? 'Everyone' : `Just ${count(seen.length)}`}
            </Solid>
          )}
        </div>
      </Page>
    )
  }

  if (step === 'news') {
    return (
      <Page
        ground="home"
        title="Anything new?"
        foot={
          <>
            <Quiet onClick={() => setStep('who')}>Back</Quiet>
            <Quiet
              disabled={busy}
              onClick={() => void run(async () => {
                await repo.visits.closeVisit(visit.id, now)
                setStep('done')
              })}
            >
              {told ? 'That’s everything' : 'Nothing new'}
            </Quiet>
          </>
        }
      >
        <p className="mt-2 text-soft">Say it the way you’d tell someone.</p>
        <NewsBox
          example="Omar moved to Berlin"
          onCountChange={setTold}
          extra={(id) => (
            <Quiet aria-pressed={seenIds.includes(id)} onClick={() => toggle(id)}>
              {seenIds.includes(id) ? 'You met too' : `I met ${peopleById.get(id)?.firstName ?? 'them'} too`}
            </Quiet>
          )}
        />
        <Problem>{error}</Problem>
      </Page>
    )
  }

  const names = joinWords(seen.map((p) => p.firstName))
  const missed = all.filter((p) => !seenIds.includes(p.id) && !p.lastMetAt).map((p) => p.firstName)
  return (
    <Page
      ground="home"
      foot={
        <>
          <QuietLink to="/everyone">Everyone</QuietLink>
          <QuietLink to="/" replace>
            Close
          </QuietLink>
        </>
      }
    >
      <div className="my-auto space-y-4 py-8 text-[1.3rem] leading-snug">
        <p>
          {seen.length === all.length ? 'You saw everyone.' : `You saw ${names}.`}
          {missed.length > 0 && ` You still haven’t met ${joinWords(missed)}.`}
        </p>
        <p>Next time, Apne will tell you what’s changed since now.</p>
      </div>
    </Page>
  )
}
