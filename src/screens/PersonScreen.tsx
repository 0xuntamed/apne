import { useLiveQuery } from 'dexie-react-hooks'
import { useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useAudioUrl } from '@/app/useObjectUrl'
import { useSubmit } from '@/app/useSubmit'
import { useToday } from '@/app/useToday'
import { Face } from '@/components/Face'
import { Page } from '@/components/Page'
import { Problem, Quiet, QuietLink, Sentence } from '@/components/ui'
import { repo } from '@/db'
import { isOwnBirth } from '@/domain/homes'
import { ageSentence, cap, familySentences, pronouns, whoIs, type Part } from '@/domain/wording'
import { prettyDay, prettyMonth } from '@/lib/date'
import { today as dayOf } from '@/models'

/** Someone, in a few sentences. Every name in them leads on through the family. */
export function PersonScreen() {
  const { id = '' } = useParams()
  const data = useData()
  const now = useToday()
  const person = data.peopleById.get(id)
  const events = useLiveQuery(() => repo.lifeEvents.timelineFor(id), [id])
  const { error, run } = useSubmit()

  if (data.loading) return <Page back="/everyone" />
  if (!person) return <Page back="/everyone" title="That person is no longer here." />

  const w = pronouns(person)
  const who: Part[] = person.isMe ? ['This is you'] : whoIs(person, data, now)
  const home = data.householdsOf(id)[0]
  const city = person.city ?? home?.city
  const place = [person.area, city].filter(Boolean).join(', ')
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(' ')

  const about: Part[][] = [
    who.length ? [...who, '.'] : ['You haven’t said how you know ', w.them, ' yet.'],
    person.addressAs ? [`You ${person.passed ? 'called' : 'call'} ${w.them} ${person.addressAs}.`] : [],
    person.passed ? [`${cap(w.they)} ${w.have} passed away.`] : [ageSentence(person, now)],
    ...familySentences(person, data, now),
  ]
  const life = person.passed
    ? []
    : [
        place && `${cap(w.they)} live${w.s} in ${place}.`,
        person.work && `${person.work}.`,
        person.school && `${person.school}.`,
      ].filter(Boolean)
  const met = person.isMe || person.passed
    ? ''
    : person.lastMetAt
      ? `You last saw ${w.them} on ${prettyDay(person.lastMetAt)}.`
      : `You haven’t met ${w.them} yet.`
  const told = (events ?? []).filter((e) => e.note && !isOwnBirth(person, e, data.graph))

  return (
    <Page
      key={id}
      back="/everyone"
      corner={<QuietLink to={`/p/${id}/edit`}>Change</QuietLink>}
      foot={
        !person.isMe && (
          <>
            <QuietLink to="/news">Add some news</QuietLink>
            <QuietLink to={`/tree/${id}`}>Family tree</QuietLink>
          </>
        )
      }
    >
      <Face person={person} size="lg" alt={fullName} className="mb-6 mt-2" />
      <h1 className="break-words text-[3.75rem] leading-[1.05]">{person.firstName}</h1>
      {(person.lastName || person.nickname) && (
        <p className="mt-1 text-soft">
          {[person.lastName && fullName, person.nickname && `“${person.nickname}”`].filter(Boolean).join(', ')}
        </p>
      )}
      <Saying text={person.pronunciation} audioId={person.audioId} />

      <div className="mt-5 space-y-4 text-[1.3rem] leading-normal">
        <p>
          {about.filter((s) => s.length && s[0] !== '').map((s, i) => (
            <span key={i}>
              <Sentence parts={s} />{' '}
            </span>
          ))}
        </p>
        {life.length > 0 && <p>{life.join(' ')}</p>}
        {met && <p>{met}</p>}
        {person.memoryHook && <p>{person.memoryHook}</p>}
        {person.notes && <p className="whitespace-pre-wrap">{person.notes}</p>}
      </div>

      {!who.length && !person.isMe && (
        <QuietLink to={`/p/${id}/relationships`} className="mt-3">
          Say how you know {w.them}
        </QuietLink>
      )}

      {told.length > 0 && (
        <ul className="mt-7" aria-label="News">
          {told.map((e) => (
            <li key={e.id} className="border-t border-line py-3">
              <p>{e.note}</p>
              <p className="text-[15px] text-soft">
                {e.date ? prettyMonth(e.date) : `Heard ${prettyMonth(dayOf(new Date(e.createdAt)))}`}
              </p>
            </li>
          ))}
        </ul>
      )}

      {person.photoIds.length === 0 && !person.isMe && (
        <label className="quiet mt-4 cursor-pointer self-start focus-within:outline-2">
          Add a photo
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void run(async () => void (await repo.media.attachPhoto(id, file)))
            }}
          />
        </label>
      )}
      <Problem>{error}</Problem>
    </Page>
  )
}

function Saying({ text, audioId }: { text?: string; audioId?: string }) {
  const url = useAudioUrl(audioId)
  const audio = useRef<HTMLAudioElement>(null)
  if (!text && !audioId) return null
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-5 text-soft">
      {text && <span>Say {text}</span>}
      {url && (
        <>
          <audio ref={audio} src={url} />
          <Quiet
            onClick={() => {
              if (!audio.current) return
              audio.current.currentTime = 0
              audio.current.play().catch(() => {
                /* the browser refused to play; the written form is still there */
              })
            }}
          >
            Hear it
          </Quiet>
        </>
      )}
    </div>
  )
}
