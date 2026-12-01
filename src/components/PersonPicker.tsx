import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useData } from '@/app/DataProvider'
import type { Person } from '@/models'
import { Avatar } from './Avatar'

function useFiltered(query: string, exclude?: Set<string>): Person[] {
  const { people } = useData()
  return useMemo(() => {
    const q = query.trim().toLowerCase()
    return people
      .filter((p) => !exclude?.has(p.id))
      .filter(
        (p) =>
          !q ||
          `${p.firstName} ${p.lastName ?? ''} ${p.nickname ?? ''}`
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) => a.firstName.localeCompare(b.firstName))
  }, [people, query, exclude])
}

/** Pick several people (membership lists). */
export function PersonMultiSelect({
  selectedIds,
  onChange,
}: {
  selectedIds: string[]
  onChange: (ids: string[]) => void
}) {
  const [q, setQ] = useState('')
  const list = useFiltered(q)
  const selected = new Set(selectedIds)

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange([...next])
  }

  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="relative border-b border-line">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search people…"
          className="w-full bg-transparent px-3 py-2.5 pl-9 text-sm outline-none placeholder:text-muted/50"
        />
      </div>
      <ul className="max-h-72 overflow-y-auto p-1">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => toggle(p.id)}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-muted"
            >
              <Avatar person={p} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm">
                {p.firstName} {p.lastName ?? ''}
              </span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  selected.has(p.id)
                    ? 'border-brand bg-brand text-white'
                    : 'border-line'
                }`}
              >
                {selected.has(p.id) && <Check size={13} />}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Pick a single person (relationship / capture flows). */
export function PersonSelect({
  value,
  onChange,
  exclude,
  placeholder = 'Choose a person',
}: {
  value?: string
  onChange: (id: string | undefined) => void
  exclude?: string[]
  placeholder?: string
}) {
  const { peopleById } = useData()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const list = useFiltered(q, new Set(exclude))
  const current = value ? peopleById.get(value) : undefined

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left text-sm"
      >
        {current ? (
          <>
            <Avatar person={current} size="sm" />
            <span className="flex-1 truncate">
              {current.firstName} {current.lastName ?? ''}
            </span>
            <span className="text-xs text-brand">Change</span>
          </>
        ) : (
          <span className="flex-1 text-muted/70">{placeholder}</span>
        )}
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="relative border-b border-line">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search people…"
          className="w-full bg-transparent px-3 py-2.5 pl-9 text-sm outline-none"
        />
      </div>
      <ul className="max-h-64 overflow-y-auto p-1">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => {
                onChange(p.id)
                setOpen(false)
                setQ('')
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-muted"
            >
              <Avatar person={p} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm">
                {p.firstName} {p.lastName ?? ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
