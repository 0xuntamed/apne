import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useSubmit } from '@/app/useSubmit'
import { PersonMultiSelect } from '@/components/PersonPicker'
import { Field, FormPage, Quiet, TextInput } from '@/components/ui'
import { repo } from '@/db'

export function GroupEditScreen({ kind }: { kind: 'household' | 'circle' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { households, circles, loading } = useData()
  const isHome = kind === 'household'
  const existing = id ? (isHome ? households : circles).find((g) => g.id === id) : undefined

  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [memberIds, setMemberIds] = useState<string[]>([])
  const { busy, error, run } = useSubmit()
  const loadedId = useRef<string | null>(null)

  useEffect(() => {
    if (!existing || loadedId.current === existing.id) return
    loadedId.current = existing.id
    setName(existing.name)
    setCity('city' in existing ? (existing.city ?? '') : '')
    setMemberIds(existing.memberIds)
  }, [existing])

  const save = () =>
    void run(async () => {
      if (!name.trim()) throw new Error('Give it a name.')
      const shared = { name: name.trim(), memberIds }
      if (isHome) {
        const payload = { ...shared, city: city.trim() || undefined }
        if (existing) await repo.groups.updateHousehold(existing.id, payload)
        else await repo.groups.createHousehold(payload)
      } else if (existing) await repo.groups.updateCircle(existing.id, shared)
      else await repo.groups.createCircle(shared)
      navigate('/everyone', { replace: true })
    })

  const remove = () => {
    if (!existing || !confirm(`Delete “${existing.name}”? The people stay.`)) return
    void run(async () => {
      if (isHome) await repo.groups.deleteHousehold(existing.id)
      else await repo.groups.deleteCircle(existing.id)
      navigate('/everyone', { replace: true })
    })
  }

  return (
    <FormPage
      title={existing ? existing.name : isHome ? 'A home' : 'A circle of friends'}
      onSave={save}
      busy={busy}
      loading={Boolean(id && loading)}
      notFound={Boolean(id && !loading && !existing)}
      error={error}
      foot={existing && <Quiet onClick={remove}>{isHome ? 'Delete this home' : 'Delete this circle'}</Quiet>}
    >
      <Field label="Name">
        <TextInput
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={isHome ? 'Khala’s house' : 'College friends'}
        />
      </Field>
      {isHome && (
        <Field label="City">
          <TextInput value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
      )}
      <fieldset>
        <legend className="text-[15px] text-soft">{isHome ? 'Who lives there?' : 'Who’s in it?'}</legend>
        <PersonMultiSelect selectedIds={memberIds} onChange={setMemberIds} includeMe={isHome} />
      </fieldset>
    </FormPage>
  )
}
