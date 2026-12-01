import { Home, Layers, Plus, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { Avatar } from '@/components/Avatar'
import { EmptyState } from '@/components/ui'
import type { Person } from '@/models'

function AvatarStack({ members }: { members: Person[] }) {
  return (
    <div className="flex -space-x-2">
      {members.slice(0, 4).map((p) => (
        <div key={p.id} className="ring-2 ring-surface rounded-full">
          <Avatar person={p} size="sm" />
        </div>
      ))}
      {members.length > 4 && (
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted text-xs text-muted ring-2 ring-surface">
          +{members.length - 4}
        </div>
      )}
    </div>
  )
}

export function GroupsScreen() {
  const { households, circles, peopleById } = useData()
  const members = (ids: string[]) =>
    ids.map((id) => peopleById.get(id)).filter((p): p is Person => Boolean(p))

  return (
    <div>
      <header className="flex items-center justify-between pb-4 pt-[calc(var(--safe-top)+1.5rem)]">
        <h1 className="text-2xl font-semibold tracking-tight">Groups</h1>
        <Link
          to="/graph"
          className="flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-sm font-medium"
        >
          <Share2 size={15} /> Graph
        </Link>
      </header>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Home size={16} className="text-brand" /> Households
        </h2>
        <Link to="/household/new" className="text-sm text-brand">
          <Plus size={18} />
        </Link>
      </div>
      {households.length === 0 ? (
        <EmptyState title="No households yet">
          Group people who live together.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {households.map((h) => (
            <li key={h.id}>
              <Link
                to={`/household/${h.id}`}
                className="flex items-center gap-3 rounded-card border border-line bg-surface p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{h.name}</p>
                  <p className="truncate text-xs text-muted">
                    {[h.city, `${h.memberIds.length} people`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <AvatarStack members={members(h.memberIds)} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mb-2 mt-7 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Layers size={16} className="text-accent" /> Circles
        </h2>
        <Link to="/circle/new" className="text-sm text-brand">
          <Plus size={18} />
        </Link>
      </div>
      {circles.length === 0 ? (
        <EmptyState title="No circles yet">
          Like "College friends" or "Dad's side".
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {circles.map((c) => (
            <li key={c.id}>
              <Link
                to={`/circle/${c.id}`}
                className="flex items-center gap-3 rounded-card border border-line bg-surface p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {c.note ?? `${c.memberIds.length} people`}
                  </p>
                </div>
                <AvatarStack members={members(c.memberIds)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
