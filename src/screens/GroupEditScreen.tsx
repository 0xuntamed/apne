import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonMultiSelect } from '@/components/PersonPicker'
import { TopBar } from '@/components/TopBar'
import { Button, Field, TextArea, TextInput } from '@/components/ui'
import { repo } from '@/db'

export function GroupEditScreen({ kind }: { kind: 'household' | 'circle' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { households, circles } = useData()

  const existing =
    kind === 'household'
      ? households.find((h) => h.id === id)
      : circles.find((c) => c.id === id)

  const [name, setName] = useState(existing?.name ?? '')
  const [city, setCity] = useState(
    existing && 'city' in existing ? (existing.city ?? '') : '',
  )
  const [area, setArea] = useState(
    existing && 'area' in existing ? (existing.area ?? '') : '',
  )
  const [note, setNote] = useState(
    existing && 'note' in existing ? (existing.note ?? '') : '',
  )
  const [memberIds, setMemberIds] = useState<string[]>(existing?.memberIds ?? [])
  const [busy, setBusy] = useState(false)

  const title = `${existing ? 'Edit' : 'New'} ${kind}`

  const save = async () => {
    if (!name.trim()) return
    setBusy(true)
    try {
      if (kind === 'household') {
        const payload = {
          name: name.trim(),
          city: city.trim() || undefined,
          area: area.trim() || undefined,
          memberIds,
        }
        if (existing) await repo.groups.updateHousehold(existing.id, payload)
        else await repo.groups.createHousehold(payload)
      } else {
        const payload = {
          name: name.trim(),
          note: note.trim() || undefined,
          memberIds,
        }
        if (existing) await repo.groups.updateCircle(existing.id, payload)
        else await repo.groups.createCircle(payload)
      }
      navigate(existing ? `/${kind}/${existing.id}` : '/groups')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-10">
      <TopBar
        back
        title={title}
        right={
          <Button onClick={save} disabled={busy || !name.trim()} className="!px-4 !py-1.5">
            Save
          </Button>
        }
      />

      <div className="space-y-4">
        <Field label="Name">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={kind === 'household' ? "Chacha's house" : 'College friends'}
            autoFocus
          />
        </Field>

        {kind === 'household' ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="City">
              <TextInput value={city} onChange={(e) => setCity(e.target.value)} />
            </Field>
            <Field label="Area">
              <TextInput value={area} onChange={(e) => setArea(e.target.value)} />
            </Field>
          </div>
        ) : (
          <Field label="Note">
            <TextArea value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        )}

        <Field label={`Members (${memberIds.length})`}>
          <PersonMultiSelect selectedIds={memberIds} onChange={setMemberIds} />
        </Field>
      </div>
    </div>
  )
}
