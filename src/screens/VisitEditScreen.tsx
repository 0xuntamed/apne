import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { PersonMultiSelect } from '@/components/PersonPicker'
import { TopBar } from '@/components/TopBar'
import { Button, Field, TextInput } from '@/components/ui'
import { repo } from '@/db'

export function VisitEditScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { households } = useData()
  const existing = useLiveQuery(
    () => (id ? repo.visits.getVisit(id) : Promise.resolve(undefined)),
    [id],
  )

  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [place, setPlace] = useState('')
  const [householdIds, setHouseholdIds] = useState<string[]>([])
  const [personIds, setPersonIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const loaded = useRef(false)

  useEffect(() => {
    if (existing && !loaded.current) {
      loaded.current = true
      setTitle(existing.title)
      setDate(existing.date)
      setPlace(existing.place ?? '')
      setHouseholdIds(existing.householdIds)
      setPersonIds(existing.personIds)
    }
  }, [existing])

  const toggleHousehold = (hid: string) =>
    setHouseholdIds((cur) =>
      cur.includes(hid) ? cur.filter((x) => x !== hid) : [...cur, hid],
    )

  const save = async () => {
    if (!title.trim() || !date) return
    setBusy(true)
    try {
      const payload = {
        title: title.trim(),
        date,
        place: place.trim() || undefined,
        householdIds,
        personIds,
      }
      const saved =
        id && existing
          ? await repo.visits.updateVisit(id, payload)
          : await repo.visits.createVisit(payload)
      navigate(`/visit/${saved.id}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!id || !confirm('Delete this visit?')) return
    await repo.visits.deleteVisit(id)
    navigate('/visits')
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-12">
      <TopBar
        back
        title={id ? 'Edit visit' : 'Plan a visit'}
        right={
          <Button
            onClick={save}
            disabled={busy || !title.trim() || !date}
            className="!px-4 !py-1.5"
          >
            Save
          </Button>
        }
      />

      <div className="space-y-4">
        <Field label="Title">
          <TextInput
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Family trip to Lahore"
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Place">
            <TextInput
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Lahore"
            />
          </Field>
        </div>

        <Field label={`Households (${householdIds.length})`}>
          {households.length === 0 ? (
            <p className="text-sm text-muted">No households yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {households.map((h) => {
                const on = householdIds.includes(h.id)
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => toggleHousehold(h.id)}
                    className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                      on
                        ? 'border-brand bg-brand/10 text-brand'
                        : 'border-line text-muted'
                    }`}
                  >
                    {on && <Check size={14} />}
                    {h.name}
                  </button>
                )
              })}
            </div>
          )}
        </Field>

        <Field label={`Extra people (${personIds.length})`} hint="Anyone not in a chosen household">
          <PersonMultiSelect selectedIds={personIds} onChange={setPersonIds} />
        </Field>

        {id && (
          <Button variant="danger" className="w-full" onClick={remove}>
            <Trash2 size={16} /> Delete visit
          </Button>
        )}
      </div>
    </div>
  )
}
