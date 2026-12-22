import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useSubmit } from '@/app/useSubmit'
import { useVisit } from '@/app/useVisit'
import { PersonMultiSelect } from '@/components/PersonPicker'
import { Field, FormPage, Quiet, TextInput } from '@/components/ui'
import { repo } from '@/db'

export function VisitEditScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { households, loading } = useData()
  const row = useVisit(id ?? '')
  const existing = id ? row : null

  const [place, setPlace] = useState('')
  const [date, setDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [householdIds, setHouseholdIds] = useState<string[]>([])
  const [personIds, setPersonIds] = useState<string[]>([])
  const { busy, error, run } = useSubmit()
  const loadedId = useRef<string | null>(null)

  useEffect(() => {
    if (!existing || loadedId.current === existing.id) return
    loadedId.current = existing.id
    setPlace(existing.place ?? existing.title)
    setDate(existing.date)
    setEndDate(existing.endDate ?? '')
    setHouseholdIds(existing.householdIds)
    setPersonIds(existing.personIds)
  }, [existing])

  const save = () =>
    void run(async () => {
      if (!date) throw new Error('Choose the day you’re going.')
      if (endDate && endDate < date) throw new Error('The last day is before the first.')
      if (!householdIds.length && !personIds.length)
        throw new Error('Choose a home, or someone you’ll see.')
      const firstHome = households.find((h) => h.id === householdIds[0])
      const payload = {
        title: place.trim() || firstHome?.name || 'Visit',
        place: place.trim() || undefined,
        date,
        endDate: endDate && endDate !== date ? endDate : undefined,
        householdIds,
        personIds,
      }
      // Moving a finished visit to a later day means it's ahead of you again.
      const reopen = existing?.closedAt && date > existing.date ? { closedAt: undefined, seenIds: undefined } : {}
      const saved = existing
        ? await repo.visits.updateVisit(existing.id, { ...payload, ...reopen })
        : await repo.visits.createVisit(payload)
      navigate(`/visit/${saved.id}`, { replace: true })
    })

  const remove = () => {
    if (!existing || !confirm('Delete this visit? The people stay.')) return
    void run(async () => {
      await repo.visits.deleteVisit(existing.id)
      navigate('/visits', { replace: true })
    })
  }

  return (
    <FormPage
      title={id ? 'Change the visit' : 'Where are you going?'}
      onSave={save}
      busy={busy}
      loading={loading || (Boolean(id) && existing === undefined)}
      notFound={Boolean(id) && existing === null}
      error={error}
      foot={existing && <Quiet onClick={remove}>Delete this visit</Quiet>}
    >
      <Field label="Place">
        <TextInput value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Lahore" />
      </Field>
      <div className="grid grid-cols-2 gap-5">
        <Field label="Day">
          <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Last day, if longer">
          <TextInput type="date" min={date} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </div>
      {households.length > 0 && (
        <fieldset>
          <legend className="text-[15px] text-soft">Whose home?</legend>
          {households.map((h) => {
            const on = householdIds.includes(h.id)
            return (
              <button
                key={h.id}
                type="button"
                className="row"
                aria-pressed={on}
                onClick={() =>
                  setHouseholdIds(on ? householdIds.filter((x) => x !== h.id) : [...householdIds, h.id])
                }
              >
                <span className={on ? 'font-medium' : ''}>{h.name}</span>
                <span className="text-[15px] text-soft">{on ? 'Going' : h.city}</span>
              </button>
            )
          })}
        </fieldset>
      )}
      <fieldset>
        <legend className="text-[15px] text-soft">
          {households.length ? 'Anyone else you’ll see?' : 'Who will you see?'}
        </legend>
        <PersonMultiSelect selectedIds={personIds} onChange={setPersonIds} />
      </fieldset>
    </FormPage>
  )
}
