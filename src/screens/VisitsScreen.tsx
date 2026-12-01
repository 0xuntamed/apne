import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarPlus, MapPin, Plane } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { TopBar } from '@/components/TopBar'
import { Chip, EmptyState } from '@/components/ui'
import { repo } from '@/db'
import { countdown, prettyDay } from '@/lib/date'
import { today, type Visit } from '@/models'

export function VisitsScreen() {
  const { households } = useData()
  const visits = useLiveQuery(() => repo.visits.listVisits(), [])
  const now = today()

  const attendeeCount = (v: Visit) => {
    const ids = new Set(v.personIds)
    for (const hid of v.householdIds) {
      households.find((h) => h.id === hid)?.memberIds.forEach((m) => ids.add(m))
    }
    return ids.size
  }

  const upcoming = (visits ?? [])
    .filter((v) => v.date >= now)
    .sort((a, b) => a.date.localeCompare(b.date))
  const past = (visits ?? [])
    .filter((v) => v.date < now)
    .sort((a, b) => b.date.localeCompare(a.date))

  const Card = ({ v }: { v: Visit }) => (
    <Link
      to={`/visit/${v.id}`}
      className="block rounded-card border border-line bg-surface p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{v.title}</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
            {v.place && (
              <>
                <MapPin size={13} /> {v.place} ·{' '}
              </>
            )}
            {prettyDay(v.date)}
          </p>
        </div>
        <Chip tone={v.date >= now ? 'brand' : 'neutral'}>
          {countdown(v.date, now)}
        </Chip>
      </div>
      <p className="mt-2 text-xs text-muted">{attendeeCount(v)} people</p>
    </Link>
  )

  return (
    <div>
      <TopBar
        back="/"
        title="Visits"
        right={
          <Link
            to="/visit/new"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white"
            aria-label="Plan a visit"
          >
            <CalendarPlus size={18} />
          </Link>
        }
      />

      {visits === undefined ? (
        <p className="py-8 text-center text-sm text-muted">Loading…</p>
      ) : upcoming.length === 0 && past.length === 0 ? (
        <EmptyState title="No visits planned" icon={<Plane size={28} />}>
          Plan a visit and we’ll build you a prep sheet of everyone you’ll meet.
        </EmptyState>
      ) : (
        <>
          {upcoming.length > 0 && (
            <>
              <h2 className="mb-2 mt-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Upcoming
              </h2>
              <div className="space-y-2">
                {upcoming.map((v) => (
                  <Card key={v.id} v={v} />
                ))}
              </div>
            </>
          )}
          {past.length > 0 && (
            <>
              <h2 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-muted">
                Past
              </h2>
              <div className="space-y-2 opacity-80">
                {past.map((v) => (
                  <Card key={v.id} v={v} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
