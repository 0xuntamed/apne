import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonListItem } from '@/components/PersonListItem'
import { TopBar } from '@/components/TopBar'
import { Button, EmptyState } from '@/components/ui'
import { repo } from '@/db'
import type { Person } from '@/models'

export function CircleScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { circles, peopleById } = useData()
  const circle = circles.find((c) => c.id === id)

  if (!circle) {
    return (
      <div>
        <TopBar back="/groups" title="Circle" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  const members = circle.memberIds
    .map((m) => peopleById.get(m))
    .filter((p): p is Person => Boolean(p))

  const remove = async () => {
    if (!confirm(`Delete the circle "${circle.name}"? People are kept.`)) return
    await repo.groups.deleteCircle(circle.id)
    navigate('/groups')
  }

  return (
    <div>
      <TopBar
        back="/groups"
        title={circle.name}
        right={
          <Link
            to={`/circle/${circle.id}/edit`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          >
            <Pencil size={18} />
          </Link>
        }
      />
      {circle.note && <p className="mb-3 text-sm text-muted">{circle.note}</p>}

      <ul className="space-y-2">
        {members.map((p) => (
          <li key={p.id}>
            <PersonListItem person={p} />
          </li>
        ))}
      </ul>

      <Button variant="danger" className="mt-6 w-full" onClick={remove}>
        <Trash2 size={16} /> Delete circle
      </Button>
    </div>
  )
}
