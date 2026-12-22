import { useState } from 'react'
import { useData } from '@/app/dataContext'
import { plain, whoIs } from '@/domain/wording'
import { today, type Person } from '@/models'
import { Quiet } from './ui'

function useMatches(query: string, exclude: string[] = [], includeMe = false): Person[] {
  const { people } = useData()
  const q = query.trim().toLowerCase()
  return people
    .filter((p) => !exclude.includes(p.id) && (includeMe || !p.isMe))
    .filter(
      (p) =>
        !q ||
        [p.firstName, p.lastName, p.nickname, p.addressAs].join(' ').toLowerCase().includes(q),
    )
    .sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.firstName.localeCompare(b.firstName))
}

function Option({ p, on, onClick }: { p: Person; on?: boolean; onClick: () => void }) {
  const data = useData()
  return (
    <button type="button" className="row" aria-pressed={on} onClick={onClick}>
      <span className={on ? 'font-medium' : ''}>
        {p.isMe ? 'You' : `${p.firstName} ${p.lastName ?? ''}`}
      </span>
      <span className="text-right text-[15px] text-soft">
        {on ? 'Added' : p.isMe ? '' : plain(whoIs(p, data, today()))}
      </span>
    </button>
  )
}

/** Pick several people. */
export function PersonMultiSelect({
  selectedIds,
  onChange,
  exclude,
  includeMe,
}: {
  selectedIds: string[]
  onChange: (ids: string[]) => void
  exclude?: string[]
  includeMe?: boolean
}) {
  const [q, setQ] = useState('')
  const list = useMatches(q, exclude, includeMe)
  const toggle = (id: string) =>
    onChange(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    )
  return (
    <div>
      <input
        className="field"
        aria-label="Find someone"
        placeholder="Find someone"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="max-h-72 overflow-y-auto">
        {list.map((p) => (
          <Option key={p.id} p={p} on={selectedIds.includes(p.id)} onClick={() => toggle(p.id)} />
        ))}
      </div>
    </div>
  )
}

/** Pick one person. */
export function PersonSelect({
  value,
  onChange,
  exclude,
  includeMe,
  placeholder = 'Choose someone',
}: {
  value?: string
  onChange: (id: string | undefined) => void
  exclude?: string[]
  includeMe?: boolean
  placeholder?: string
}) {
  const { peopleById } = useData()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const list = useMatches(q, exclude, includeMe)
  const current = value ? peopleById.get(value) : undefined

  if (!open) {
    return (
      <Quiet onClick={() => setOpen(true)}>
        {current ? (current.isMe ? 'you' : `${current.firstName} ${current.lastName ?? ''}`) : placeholder}
      </Quiet>
    )
  }
  return (
    <div>
      <input
        autoFocus
        className="field"
        aria-label="Find someone"
        placeholder="Find someone"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="max-h-64 overflow-y-auto">
        {list.map((p) => (
          <Option
            key={p.id}
            p={p}
            onClick={() => {
              onChange(p.id)
              setOpen(false)
              setQ('')
            }}
          />
        ))}
      </div>
    </div>
  )
}
