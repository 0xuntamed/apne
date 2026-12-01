import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { ageOn, formatAge } from '@/domain/age'
import { today, type Person } from '@/models'
import { Avatar } from './Avatar'
import { Chip } from './ui'

export function PersonListItem({
  person,
  subtitle,
  trailing,
}: {
  person: Person
  subtitle?: ReactNode
  trailing?: ReactNode
}) {
  const { relationOf } = useData()
  const rel = person.isMe ? undefined : relationOf(person.id)
  const age = formatAge(ageOn(person.birth, today()))

  return (
    <Link
      to={`/p/${person.id}`}
      className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 transition active:scale-[0.99]"
    >
      <Avatar person={person} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">
            {person.firstName} {person.lastName ?? ''}
          </span>
          {person.addressAs && <Chip tone="accent">{person.addressAs}</Chip>}
        </div>
        <div className="truncate text-sm text-brand">
          {person.isMe ? 'You' : rel?.label}
        </div>
        {subtitle ?? (
          <div className="truncate text-xs text-muted">
            {[age ? `${age} yrs` : null, person.city]
              .filter(Boolean)
              .join(' · ') || ' '}
          </div>
        )}
      </div>
      {trailing}
    </Link>
  )
}
