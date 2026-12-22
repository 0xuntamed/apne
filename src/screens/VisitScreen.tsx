import { useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useToday } from '@/app/useToday'
import { useVisit } from '@/app/useVisit'
import { Page } from '@/components/Page'
import { QuietLink, Sentence } from '@/components/ui'
import { lastDay, visitLabel } from '@/domain/moment'
import { joinParts } from '@/domain/wording'
import { prettyDay } from '@/lib/date'
import { EveScreen } from './moments/EveScreen'
import { RoomScreen } from './moments/RoomScreen'
import { WayHomeScreen } from './moments/WayHomeScreen'

/** One visit, opened by hand: ahead of you, under way, or behind you. */
export function VisitScreen({ step }: { step?: 'home' }) {
  const { id = '' } = useParams()
  const { loading, peopleById } = useData()
  const now = useToday()
  const visit = useVisit(id)

  if (loading || visit === undefined) return <Page back="/visits" />
  if (visit === null) return <Page back="/visits" title="That visit is no longer here." />
  if (step === 'home') return <WayHomeScreen key={id} visit={visit} />

  if (!visit.closedAt && visit.date > now) return <EveScreen visit={visit} back />
  if (!visit.closedAt && lastDay(visit) >= now) return <RoomScreen visit={visit} back />

  const seen = (visit.seenIds ?? []).filter((x) => peopleById.has(x))
  return (
    <Page
      back="/visits"
      title={visitLabel(visit)}
      corner={<QuietLink to={`/visit/${id}/edit`}>Change</QuietLink>}
      foot={<QuietLink to={`/visit/${id}/home`}>{seen.length ? 'Change who you saw' : 'Say who you saw'}</QuietLink>}
    >
      <p className="mt-2 text-soft">{prettyDay(visit.date)}</p>
      <p className="mt-6 text-[1.3rem] leading-normal">
        {seen.length ? (
          <Sentence
            parts={['You saw ', ...joinParts(seen.map((x) => ({ id: x, name: peopleById.get(x)!.firstName }))), '.']}
          />
        ) : (
          'You haven’t said who you saw.'
        )}
      </p>
    </Page>
  )
}
