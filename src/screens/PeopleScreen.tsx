import { Search, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonListItem } from '@/components/PersonListItem'
import { EmptyState, TextInput } from '@/components/ui'

export function PeopleScreen() {
  const { search, people } = useData()
  const [q, setQ] = useState('')
  const results = search(q)

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 bg-paper/80 px-4 pb-3 pt-[calc(var(--safe-top)+1rem)] backdrop-blur">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">People</h1>
          <Link
            to="/add"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white"
            aria-label="Add person"
          >
            <UserPlus size={18} />
          </Link>
        </div>
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, relation, city…"
            className="!pl-10"
            autoComplete="off"
          />
        </div>
      </div>

      <p className="mb-2 mt-1 text-xs text-muted">
        {q ? `${results.length} found` : `${people.length} people`}
      </p>

      {results.length === 0 ? (
        <EmptyState title="No one matches" icon={<Search size={28} />}>
          Try a different name, relation, or city.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {results.map((p) => (
            <li key={p.id}>
              <PersonListItem person={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
