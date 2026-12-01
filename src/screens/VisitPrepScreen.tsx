import { useLiveQuery } from 'dexie-react-hooks'
import { MapPin, Pencil, Sparkles, Volume2 } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { Avatar } from '@/components/Avatar'
import { TopBar } from '@/components/TopBar'
import { Chip, EmptyState } from '@/components/ui'
import { repo } from '@/db'
import { countdown, prettyDay } from '@/lib/date'
import { buildPrepSheet, type PrepEntry } from '@/domain/visitPrep'
import { today } from '@/models'

export function VisitPrepScreen() {
  const { id = '' } = useParams()
  const { people, households, relationOf } = useData()
  const visit = useLiveQuery(() => repo.visits.getVisit(id), [id])
  const lifeEvents = useLiveQuery(() => repo.lifeEvents.listLifeEvents(), [])
  const visits = useLiveQuery(() => repo.visits.listVisits(), [])

  const now = today()

  const sheet = useMemo(() => {
    if (!visit || !lifeEvents) return undefined
    const prevVisitDate = (visits ?? [])
      .filter((v) => v.id !== visit.id && v.date < visit.date)
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.date
    return buildPrepSheet(visit, {
      people,
      households,
      lifeEvents,
      relationOf,
      today: now,
      prevVisitDate,
    })
  }, [visit, lifeEvents, visits, people, households, relationOf, now])

  if (visit === undefined) {
    return (
      <div>
        <TopBar back="/visits" title="Visit" />
        <p className="py-8 text-center text-sm text-muted">Loading…</p>
      </div>
    )
  }
  if (!visit) {
    return (
      <div>
        <TopBar back="/visits" title="Visit" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  return (
    <div>
      <TopBar
        back="/visits"
        title={visit.title}
        right={
          <Link
            to={`/visit/${visit.id}/edit`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          >
            <Pencil size={18} />
          </Link>
        }
      />

      {/* Summary */}
      <div className="mb-5 rounded-card border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm text-muted">
            {visit.place && (
              <>
                <MapPin size={14} /> {visit.place} ·{' '}
              </>
            )}
            {prettyDay(visit.date)}
          </p>
          <Chip tone="brand">{countdown(visit.date, now)}</Chip>
        </div>
        {sheet && (
          <p className="mt-2 text-sm">
            <span className="font-medium">{sheet.attendeeCount} people</span>
            {sheet.neverMetCount > 0 && (
              <span className="text-brand">
                {' '}
                · {sheet.neverMetCount} you’ve never met
              </span>
            )}
          </p>
        )}
      </div>

      {!sheet || sheet.attendeeCount === 0 ? (
        <EmptyState title="No one added yet" icon={<Sparkles size={26} />}>
          Edit this visit to add households or people, then your prep sheet
          appears here.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {sheet.groups.map((group) => (
            <section key={group.household?.id ?? group.title}>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-sm font-semibold">{group.title}</h2>
                {group.household?.city && (
                  <span className="text-xs text-muted">{group.household.city}</span>
                )}
              </div>
              <div className="space-y-2">
                {group.entries.map((entry) => (
                  <PrepCard key={entry.person.id} entry={entry} />
                ))}
              </div>
            </section>
          ))}

          <Link
            to={`/practice?visit=${visit.id}`}
            className="mt-2 flex items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-medium text-white"
          >
            <Sparkles size={16} /> Practice these names
          </Link>
        </div>
      )}
    </div>
  )
}

function PrepCard({ entry }: { entry: PrepEntry }) {
  const { person, relationLabel, ageLabel, changeLine, updates, neverMet } = entry
  return (
    <Link
      to={`/p/${person.id}`}
      className="block rounded-card border border-line bg-surface p-3"
    >
      <div className="flex gap-3">
        <Avatar person={person} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">
              {person.firstName} {person.lastName ?? ''}
            </span>
            {person.addressAs && <Chip tone="accent">{person.addressAs}</Chip>}
            {neverMet && <Chip tone="brand">Never met</Chip>}
            {entry.newSinceLastVisit && !neverMet && <Chip>New</Chip>}
          </div>

          {relationLabel && (
            <p className="mt-0.5 text-sm text-brand">{relationLabel}</p>
          )}

          {person.pronunciation && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Volume2 size={12} /> {person.pronunciation}
            </p>
          )}

          <p className="mt-1 text-sm">
            {ageLabel && <span>{ageLabel} yrs</span>}
            {changeLine && <span className="text-muted"> · {changeLine}</span>}
          </p>

          {person.memoryHook && (
            <p className="mt-1 text-sm text-brand">💡 {person.memoryHook}</p>
          )}

          {updates.length > 0 && (
            <ul className="mt-2 space-y-1">
              {updates.map((u) => (
                <li key={u.id} className="flex items-start gap-1.5 text-xs text-muted">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/60" />
                  {u.note ?? u.type}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Link>
  )
}
