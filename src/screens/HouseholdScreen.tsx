import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonListItem } from '@/components/PersonListItem'
import { TopBar } from '@/components/TopBar'
import { Button, EmptyState } from '@/components/ui'
import { repo } from '@/db'
import type { Person } from '@/models'

export function HouseholdScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { households, peopleById } = useData()
  const household = households.find((h) => h.id === id)

  if (!household) {
    return (
      <div>
        <TopBar back="/groups" title="Household" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  const members = household.memberIds
    .map((m) => peopleById.get(m))
    .filter((p): p is Person => Boolean(p))

  const remove = async () => {
    if (!confirm(`Delete the household "${household.name}"? People are kept.`))
      return
    await repo.groups.deleteHousehold(household.id)
    navigate('/groups')
  }

  return (
    <div>
      <TopBar
        back="/groups"
        title={household.name}
        right={
          <Link
            to={`/household/${household.id}/edit`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          >
            <Pencil size={18} />
          </Link>
        }
      />
      {(household.city || household.area) && (
        <p className="mb-3 text-sm text-muted">
          {[household.area, household.city].filter(Boolean).join(', ')}
        </p>
      )}

      <ul className="space-y-2">
        {members.map((p) => (
          <li key={p.id}>
            <PersonListItem person={p} />
          </li>
        ))}
      </ul>

      <Button variant="danger" className="mt-6 w-full" onClick={remove}>
        <Trash2 size={16} /> Delete household
      </Button>
    </div>
  )
}
