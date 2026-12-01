import { useLiveQuery } from 'dexie-react-hooks'
import {
  Brain,
  CalendarHeart,
  ChevronRight,
  Search,
  Settings,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonListItem } from '@/components/PersonListItem'
import { Button, Chip, EmptyState, SectionTitle, TextInput } from '@/components/ui'
import { db, repo } from '@/db'
import { seedDemoData } from '@/db/seed'
import { neededCards } from '@/domain/practice'
import { countdown, prettyDay } from '@/lib/date'
import { today } from '@/models'

export function HomeScreen() {
  const { search, me, people, graph, meId } = useData()
  const [q, setQ] = useState('')

  const recentEvents = useLiveQuery(
    () => db.lifeEvents.orderBy('date').reverse().limit(6).toArray(),
    [],
  )

  const now = today()
  const nextVisit = useLiveQuery(async () => {
    const vs = await repo.visits.listVisits()
    return vs.find((v) => v.date >= now)
  }, [now])

  // Keep practice cards in sync with the people, once per mount.
  const cardsEnsured = useRef(false)
  useEffect(() => {
    if (cardsEnsured.current || !graph || !meId) return
    cardsEnsured.current = true
    void repo.reviewCards.ensureCards(neededCards(people, graph, meId), now)
  }, [graph, meId, people, now])
  const dueCount = useLiveQuery(() => repo.reviewCards.countDue(now), [now])

  const results = q ? search(q) : []

  return (
    <div>
      <header className="flex items-center gap-3 pb-5 pt-[calc(var(--safe-top)+1.5rem)]">
        <img src="/app-icon.svg" alt="" className="h-10 w-10 rounded-2xl" />
        <div className="flex-1">
          <p className="text-sm text-muted">
            {me ? `Hello${me.firstName !== 'You' ? `, ${me.firstName}` : ''}` : 'Welcome'}
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            Everyone, remembered.
          </h1>
        </div>
        <Link
          to="/settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          aria-label="Settings"
        >
          <Settings size={20} />
        </Link>
      </header>

      <div className="relative mb-4">
        <Search
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <TextInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search anyone…"
          className="!pl-10"
          autoComplete="off"
        />
      </div>

      {q ? (
        results.length ? (
          <ul className="space-y-2">
            {results.map((p) => (
              <li key={p.id}>
                <PersonListItem person={p} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No one matches">Try another name or relation.</EmptyState>
        )
      ) : people.length === 0 ? (
        <Welcome />
      ) : (
        <>
          {nextVisit ? (
            <Link
              to={`/visit/${nextVisit.id}`}
              className="mb-3 block rounded-card border border-brand/30 bg-brand/5 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Next visit
                </span>
                <Chip tone="brand">{countdown(nextVisit.date, now)}</Chip>
              </div>
              <p className="mt-1 font-medium">{nextVisit.title}</p>
              <p className="text-sm text-muted">
                {[nextVisit.place, prettyDay(nextVisit.date)]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </Link>
          ) : (
            <Link
              to="/visit/new"
              className="mb-3 flex items-center gap-3 rounded-card border border-dashed border-line bg-surface p-4"
            >
              <CalendarHeart className="text-accent" size={22} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Plan a visit</span>
                <span className="block text-xs text-muted">
                  Get a prep sheet of everyone you’ll meet
                </span>
              </span>
            </Link>
          )}

          <Link
            to="/practice"
            className="mb-3 flex items-center gap-3 rounded-card border border-accent/30 bg-accent/5 p-4"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Brain size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Practice now</span>
              <span className="block text-xs text-muted">
                {dueCount
                  ? `${dueCount} ${dueCount === 1 ? 'name' : 'names'} due`
                  : 'All caught up — review anytime'}
              </span>
            </span>
            <ChevronRight size={18} className="text-muted" />
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/capture"
              className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4"
            >
              <Sparkles className="text-brand" size={22} />
              <span className="text-sm font-medium">Quick update</span>
              <span className="text-xs text-muted">New baby, marriage, a move…</span>
            </Link>
            <Link
              to="/visits"
              className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4"
            >
              <CalendarHeart className="text-accent" size={22} />
              <span className="text-sm font-medium">Visits</span>
              <span className="text-xs text-muted">{people.length} people to prep</span>
            </Link>
          </div>

          <SectionTitle>Recent life updates</SectionTitle>
          {recentEvents === undefined ? (
            <p className="py-6 text-center text-sm text-muted">Loading…</p>
          ) : recentEvents.length === 0 ? (
            <EmptyState title="No updates yet">
              Capture a life update and it will show up here.
            </EmptyState>
          ) : (
            <ul className="space-y-2">
              {recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-card border border-line bg-surface p-3"
                >
                  <div className="flex items-center gap-2">
                    <Chip tone="brand">{ev.type}</Chip>
                    {ev.date && (
                      <span className="text-xs text-muted">{prettyDay(ev.date)}</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm">{ev.note ?? describeEvent(ev.type)}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

function describeEvent(type: string): string {
  return `A ${type} update`
}

function Welcome() {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <span className="text-brand/70">
        <UserPlus size={30} />
      </span>
      <h2 className="text-lg font-semibold">Welcome to Apne</h2>
      <p className="max-w-xs text-sm text-muted">
        Your private space to remember everyone — family, friends, and the little
        ones. Nothing ever leaves your device.
      </p>
      <div className="mt-3 flex w-full max-w-xs flex-col gap-2">
        <Link
          to="/add"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 text-sm font-medium text-white"
        >
          <UserPlus size={16} /> Add your first person
        </Link>
        <Button variant="soft" className="w-full" onClick={() => void seedDemoData()}>
          Load a demo family
        </Button>
      </div>
    </div>
  )
}
