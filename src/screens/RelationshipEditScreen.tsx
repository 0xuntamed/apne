import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { Avatar } from '@/components/Avatar'
import { PersonSelect } from '@/components/PersonPicker'
import { TopBar } from '@/components/TopBar'
import { Button, EmptyState, Field, Select } from '@/components/ui'
import { repo } from '@/db'
import type { PartnerStatus, Relationship, RelationshipType } from '@/models'

type AddKind = 'parent' | 'child' | 'partner' | 'sibling' | 'friend'

export function RelationshipEditScreen() {
  const { id = '' } = useParams()
  const { peopleById } = useData()
  const person = peopleById.get(id)
  const edges = useLiveQuery(() => repo.relationships.edgesForPerson(id), [id])

  const [kind, setKind] = useState<AddKind>('parent')
  const [otherId, setOtherId] = useState<string>()
  const [status, setStatus] = useState<PartnerStatus>('married')
  const [busy, setBusy] = useState(false)

  if (!person) {
    return (
      <div className="mx-auto max-w-md px-4">
        <TopBar back title="Relationships" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  const add = async () => {
    if (!otherId) return
    setBusy(true)
    try {
      if (kind === 'parent') {
        await repo.relationships.addRelationship({
          type: 'parent',
          fromId: otherId,
          toId: id,
        })
      } else if (kind === 'child') {
        await repo.relationships.addRelationship({
          type: 'parent',
          fromId: id,
          toId: otherId,
        })
      } else {
        await repo.relationships.addRelationship({
          type: kind as RelationshipType,
          fromId: id,
          toId: otherId,
          status: kind === 'partner' ? status : undefined,
        })
      }
      setOtherId(undefined)
    } finally {
      setBusy(false)
    }
  }

  const describeEdge = (e: Relationship): string => {
    if (e.type === 'parent') return e.toId === id ? 'Parent' : 'Child'
    if (e.type === 'partner') return capitalize(e.status ?? 'partner')
    return capitalize(e.type)
  }
  const otherOf = (e: Relationship) => (e.fromId === id ? e.toId : e.fromId)

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-12">
      <TopBar back={`/p/${id}`} title={`${person.firstName}’s links`} />

      {/* Add */}
      <div className="space-y-3 rounded-card border border-line bg-surface p-3">
        <div className="flex flex-wrap gap-1.5">
          {(['parent', 'child', 'partner', 'sibling', 'friend'] as AddKind[]).map(
            (k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`rounded-full px-3 py-1 text-xs capitalize ${
                  kind === k ? 'bg-brand text-white' : 'bg-surface-muted text-muted'
                }`}
              >
                {k}
              </button>
            ),
          )}
        </div>
        <PersonSelect
          value={otherId}
          onChange={setOtherId}
          exclude={[id]}
          placeholder={`Who is the ${kind}?`}
        />
        {kind === 'partner' && (
          <Field label="Status">
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as PartnerStatus)}
            >
              <option value="married">Married</option>
              <option value="engaged">Engaged</option>
              <option value="partner">Partner</option>
              <option value="separated">Separated</option>
            </Select>
          </Field>
        )}
        <Button onClick={add} disabled={!otherId || busy} className="w-full">
          <Plus size={16} /> Add relationship
        </Button>
        {kind === 'sibling' && (
          <p className="text-xs text-muted">
            Tip: if both parents are in the app, siblings are detected
            automatically — you only need this when parents are missing.
          </p>
        )}
      </div>

      {/* Existing */}
      <h2 className="mb-2 mt-6 text-sm font-semibold">Current</h2>
      {!edges || edges.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">No links yet.</p>
      ) : (
        <ul className="space-y-2">
          {edges.map((e) => {
            const other = peopleById.get(otherOf(e))
            if (!other) return null
            return (
              <li
                key={e.id}
                className="flex items-center gap-3 rounded-card border border-line bg-surface p-3"
              >
                <Avatar person={other} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {other.firstName} {other.lastName ?? ''}
                  </p>
                  <p className="text-xs text-muted">{describeEdge(e)}</p>
                </div>
                <button
                  onClick={() => repo.relationships.removeRelationship(e.id)}
                  aria-label="Remove"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
                >
                  <X size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function capitalize(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s
}
