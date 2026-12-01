import { useLiveQuery } from 'dexie-react-hooks'
import {
  Briefcase,
  CalendarClock,
  GitFork,
  GraduationCap,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Volume2,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { useAudioUrl } from '@/app/useObjectUrl'
import { Avatar } from '@/components/Avatar'
import { TopBar } from '@/components/TopBar'
import { Button, Chip, EmptyState, Select, TextInput } from '@/components/ui'
import { repo } from '@/db'
import { ageOn, formatAge, sinceLastMet } from '@/domain/age'
import { prettyDay } from '@/lib/date'
import {
  lifeEventTypeSchema,
  today,
  type LifeEventType,
  type PartnerStatus,
  type Person,
} from '@/models'

export function PersonScreen() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { peopleById, graph, relationOf, householdsOf, circlesOf } = useData()
  const person = peopleById.get(id)

  const events = useLiveQuery(() => repo.lifeEvents.timelineFor(id), [id])

  if (!person) {
    return (
      <div>
        <TopBar back="/people" title="Person" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  const rel = person.isMe ? undefined : relationOf(id)
  const age = formatAge(ageOn(person.birth, today()))
  const change = sinceLastMet(person.birth, person.lastMetAt, today())

  const related = (ids: string[]) =>
    ids.map((x) => peopleById.get(x)).filter((p): p is Person => Boolean(p))
  const partners =
    graph?.partnerEntries(id).map((e) => ({
      person: peopleById.get(e.id),
      status: e.status,
    })) ?? []
  const children = related(graph?.childIdsOf(id) ?? [])
  const parents = related(graph?.parentIdsOf(id) ?? [])
  const siblings = related(graph?.siblingIdsOf(id) ?? [])
  const homes = householdsOf(id)
  const circles = circlesOf(id)

  const remove = async () => {
    if (person.isMe) {
      alert('This is you — you can’t delete yourself.')
      return
    }
    if (!confirm(`Delete ${person.firstName}? This cannot be undone.`)) return
    await repo.people.deletePerson(id)
    navigate('/people')
  }

  return (
    <div>
      <TopBar
        back
        title=""
        right={
          <div className="flex items-center gap-1">
            <Link
              to={`/p/${id}/edit`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
              aria-label="Edit"
            >
              <Pencil size={18} />
            </Link>
            {!person.isMe && (
              <button
                onClick={remove}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
                aria-label="Delete"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        }
      />

      {/* Identity */}
      <div className="flex flex-col items-center pt-2 text-center">
        <Avatar person={person} size="xl" />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          {person.firstName} {person.lastName ?? ''}
        </h1>
        {person.nickname && (
          <p className="text-sm text-muted">“{person.nickname}”</p>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {person.addressAs && <Chip tone="accent">You call them {person.addressAs}</Chip>}
          {rel && <Chip tone="brand">{person.isMe ? 'You' : rel.label}</Chip>}
          {rel && rel.side !== 'none' && rel.side !== 'unknown' && (
            <Chip>{rel.side}</Chip>
          )}
        </div>

        {(person.pronunciation || person.audioId) && (
          <Pronunciation text={person.pronunciation} audioId={person.audioId} />
        )}

        {rel && rel.chain !== rel.label && !person.isMe && (
          <p className="mt-2 text-sm text-muted">{rel.chain}</p>
        )}

        {(age || change) && (
          <p className="mt-2 text-sm">
            {age && <span className="font-medium">{age} years old</span>}
            {change && <span className="text-muted"> · {change}</span>}
          </p>
        )}

        {person.memoryHook && (
          <p className="mt-3 rounded-card bg-brand/10 px-4 py-2 text-sm text-brand">
            💡 {person.memoryHook}
          </p>
        )}
      </div>

      {/* Tree / graph */}
      <div className="mt-4 flex gap-2">
        <Link
          to={`/tree/${id}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-surface-muted py-2 text-sm font-medium"
        >
          <GitFork size={15} /> Family tree
        </Link>
        <Link
          to="/graph"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-surface-muted py-2 text-sm font-medium"
        >
          <Share2 size={15} /> Graph
        </Link>
      </div>

      {/* Facts */}
      <div className="mt-5 space-y-1.5">
        {(person.city || person.area) && (
          <InfoRow icon={<MapPin size={16} />}>
            {[person.area, person.city].filter(Boolean).join(', ')}
          </InfoRow>
        )}
        {person.work && (
          <InfoRow icon={<Briefcase size={16} />}>{person.work}</InfoRow>
        )}
        {person.school && (
          <InfoRow icon={<GraduationCap size={16} />}>{person.school}</InfoRow>
        )}
        {person.lastMetAt && (
          <InfoRow icon={<CalendarClock size={16} />}>
            Last met {prettyDay(person.lastMetAt)}
          </InfoRow>
        )}
      </div>

      {/* Relationships */}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Relationships</h2>
        <Link
          to={`/p/${id}/relationships`}
          className="flex items-center gap-1 text-sm text-brand"
        >
          <Link2 size={15} /> Edit
        </Link>
      </div>
      <div className="mt-2 space-y-3">
        <ChipRow label="Partner" people={partners.map((p) => p.person)} statuses={partners.map((p) => p.status)} />
        <ChipRow label="Children" people={children} />
        <ChipRow label="Parents" people={parents} />
        <ChipRow label="Siblings" people={siblings} />
      </div>

      {/* Groups */}
      {(homes.length > 0 || circles.length > 0) && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold">Belongs to</h2>
          <div className="flex flex-wrap gap-2">
            {homes.map((h) => (
              <Link key={h.id} to={`/household/${h.id}`}>
                <Chip tone="neutral">🏠 {h.name}</Chip>
              </Link>
            ))}
            {circles.map((c) => (
              <Link key={c.id} to={`/circle/${c.id}`}>
                <Chip tone="neutral">◍ {c.name}</Chip>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {person.notes && (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold">Notes</h2>
          <p className="whitespace-pre-wrap rounded-card border border-line bg-surface p-3 text-sm">
            {person.notes}
          </p>
        </div>
      )}

      {/* Timeline */}
      <Timeline personId={id} events={events ?? []} />
    </div>
  )
}

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-ink/90">
      <span className="text-muted">{icon}</span>
      {children}
    </div>
  )
}

function ChipRow({
  label,
  people,
  statuses,
}: {
  label: string
  people: (Person | undefined)[]
  statuses?: (PartnerStatus | undefined)[]
}) {
  const valid = people.filter((p): p is Person => Boolean(p))
  if (valid.length === 0) return null
  return (
    <div>
      <p className="mb-1 text-xs text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {valid.map((p, i) => (
          <Link
            key={p.id}
            to={`/p/${p.id}`}
            className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3"
          >
            <Avatar person={p} size="sm" />
            <span className="text-sm">
              {p.firstName}
              {statuses?.[i] && statuses[i] !== 'married' && (
                <span className="text-xs text-muted"> · {statuses[i]}</span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}

function Pronunciation({ text, audioId }: { text?: string; audioId?: string }) {
  const url = useAudioUrl(audioId)
  return (
    <button
      type="button"
      disabled={!url}
      onClick={() => url && void new Audio(url).play()}
      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-sm text-muted disabled:opacity-100"
    >
      {audioId && <Volume2 size={15} className={url ? 'text-brand' : ''} />}
      {text ? <span>{text}</span> : <span>Play name</span>}
    </button>
  )
}

const EVENT_TYPES = lifeEventTypeSchema.options

function Timeline({
  personId,
  events,
}: {
  personId: string
  events: Awaited<ReturnType<typeof repo.lifeEvents.timelineFor>>
}) {
  const [adding, setAdding] = useState(false)
  const [type, setType] = useState<LifeEventType>('other')
  const [note, setNote] = useState('')
  const [date, setDate] = useState('')

  const add = async () => {
    if (!note.trim() && !date) return
    await repo.lifeEvents.createLifeEvent({
      personIds: [personId],
      type,
      date: date || undefined,
      note: note.trim() || undefined,
    })
    setNote('')
    setDate('')
    setType('other')
    setAdding(false)
  }

  return (
    <div className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Timeline</h2>
        <button
          onClick={() => setAdding((a) => !a)}
          className="flex items-center gap-1 text-sm text-brand"
        >
          <Plus size={15} /> Add
        </button>
      </div>

      {adding && (
        <div className="mb-3 space-y-2 rounded-card border border-line bg-surface p-3">
          <div className="grid grid-cols-2 gap-2">
            <Select value={type} onChange={(e) => setType(e.target.value as LifeEventType)}>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <TextInput
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What happened?"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={add}>Save</Button>
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">Nothing noted yet.</p>
      ) : (
        <ol className="relative space-y-3 border-l border-line pl-4">
          {events.map((ev) => (
            <li key={ev.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand" />
              <div className="flex items-center gap-2">
                <Chip tone="brand">{ev.type}</Chip>
                {ev.date && (
                  <span className="text-xs text-muted">{prettyDay(ev.date)}</span>
                )}
              </div>
              {ev.note && <p className="mt-1 text-sm">{ev.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
