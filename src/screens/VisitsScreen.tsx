import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { useToday } from '@/app/useToday'
import { Page } from '@/components/Page'
import { QuietLink, SubHeading } from '@/components/ui'
import { repo } from '@/db'
import { lastDay, visitLabel } from '@/domain/moment'
import { prettyDay, whenWords } from '@/lib/date'
import type { Visit } from '@/models'

export function VisitsScreen() {
  const now = useToday()
  const visits = useLiveQuery(() => repo.visits.listVisits(), [])
  const isAhead = (v: Visit) => !v.closedAt && lastDay(v) >= now
  const ahead = (visits ?? []).filter(isAhead)
  const past = (visits ?? []).filter((v) => !isAhead(v)).reverse()

  const rows = (list: Visit[], when: (v: Visit) => string) =>
    list.map((v) => (
      <Link key={v.id} to={`/visit/${v.id}`} className="row">
        <span className="text-[1.6rem] font-medium leading-tight">{visitLabel(v)}</span>
        <span className="shrink-0 text-[15px] text-soft">{when(v)}</span>
      </Link>
    ))

  return (
    <Page back="/everyone" title="Visits" corner={<QuietLink to="/visit/new">Plan a visit</QuietLink>}>
      {visits?.length === 0 && (
        <p className="mt-6 text-[1.3rem] leading-snug">
          Tell Apne when you’re going and whose home. It’ll have everyone ready the night before.
        </p>
      )}
      {ahead.length > 0 && (
        <section>
          <SubHeading>Ahead</SubHeading>
          {rows(ahead, (v) => (v.date <= now ? 'now' : whenWords(v.date, now)))}
        </section>
      )}
      {past.length > 0 && (
        <section>
          <SubHeading>Before</SubHeading>
          {rows(past, (v) => prettyDay(v.date))}
        </section>
      )}
    </Page>
  )
}
