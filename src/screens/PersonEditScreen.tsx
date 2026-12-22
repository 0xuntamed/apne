import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useBlobPreview } from '@/app/useObjectUrl'
import { useRecorder } from '@/app/useRecorder'
import { useSubmit } from '@/app/useSubmit'
import { Face } from '@/components/Face'
import { LINK_KINDS, linkDraft, type LinkKind } from '@/components/links'
import { PersonSelect } from '@/components/PersonPicker'
import { Field, FormPage, Problem, Quiet, QuietLink, Select, TextArea, TextInput } from '@/components/ui'
import { repo } from '@/db'
import { today, type Birth, type Gender, type PersonDraft } from '@/models'

type BirthMode = 'unknown' | Birth['kind']

const TEXT_FIELDS = [
  'firstName', 'lastName', 'nickname', 'addressAs', 'pronunciation', 'city', 'area',
  'work', 'school', 'lastMetAt', 'memoryHook', 'relationOverride', 'notes',
] as const
type TextField = (typeof TEXT_FIELDS)[number]
type Texts = Record<TextField, string>
const BLANK = Object.fromEntries(TEXT_FIELDS.map((k) => [k, ''])) as Texts

export function PersonEditScreen() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { peopleById, meId, graph, households, householdsOf, loading } = useData()
  const existing = id ? peopleById.get(id) : undefined
  const isMe = Boolean(existing?.isMe)

  const [text, setText] = useState<Texts>(BLANK)
  const [gender, setGender] = useState<Gender | ''>('')
  const [passed, setPassed] = useState(false)
  const [birthMode, setBirthMode] = useState<BirthMode>('unknown')
  const [birthValue, setBirthValue] = useState('')
  const [homeId, setHomeId] = useState('')

  // How a new person is linked in: "They are the child of …".
  const [kind, setKind] = useState<LinkKind | ''>('')
  const [ofId, setOfId] = useState<string | undefined>(params.get('of') ?? undefined)
  const [bothParents, setBothParents] = useState(true)

  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [dropPhoto, setDropPhoto] = useState(false)
  const [dropAudio, setDropAudio] = useState(false)
  const photoPreview = useBlobPreview(photoFile)
  const recorder = useRecorder()

  const { busy, error, clearError, run } = useSubmit()
  const loadedId = useRef<string | null>(null)
  /** Set once a new person is stored, so a retry after a failed photo can't add them twice. */
  const createdId = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (loading || (id && !existing)) return
    const key = existing?.id ?? 'new'
    if (loadedId.current === key) return
    loadedId.current = key
    createdId.current = undefined
    setText(
      Object.fromEntries(TEXT_FIELDS.map((k) => [k, existing?.[k] ?? ''])) as Texts,
    )
    setGender(existing?.gender ?? '')
    setPassed(Boolean(existing?.passed))
    const b = existing?.birth
    setBirthMode(b?.kind ?? 'unknown')
    setBirthValue(
      !b ? '' : b.kind === 'date' ? b.date : String(b.kind === 'year' ? b.year : b.approxAge),
    )
    setHomeId(existing ? (householdsOf(existing.id)[0]?.id ?? '') : '')
    setPhotoFile(null)
    setDropPhoto(false)
    setDropAudio(false)
    clearError()
  }, [id, existing, loading, householdsOf, clearError])

  const input = (k: TextField, more: Partial<Parameters<typeof TextInput>[0]> = {}) => (
    <TextInput value={text[k]} onChange={(e) => setText({ ...text, [k]: e.target.value })} {...more} />
  )

  const buildBirth = (): Birth | undefined => {
    if (birthMode === 'unknown' || !birthValue) return undefined
    if (birthMode === 'date') return { kind: 'date', date: birthValue }
    if (birthMode === 'year') return { kind: 'year', year: Number(birthValue) }
    const old = existing?.birth
    // An untouched age keeps the day it was true; a new one is true today.
    return old?.kind === 'approx' && String(old.approxAge) === birthValue
      ? old
      : { kind: 'approx', approxAge: Number(birthValue), asOf: today() }
  }

  const other = ofId ?? meId
  const otherPartner =
    kind === 'child' && other
      ? graph?.partnerEntries(other).filter((e) => e.status !== 'separated')
      : undefined
  const secondParent = otherPartner?.length === 1 ? peopleById.get(otherPartner[0].id) : undefined

  const save = () =>
    void run(async () => {
      if (!text.firstName.trim()) throw new Error('Add their first name.')
      const draft: PersonDraft = {
        ...(Object.fromEntries(
          TEXT_FIELDS.map((k) => [k, text[k].trim() || undefined]),
        ) as Partial<Texts>),
        firstName: text.firstName.trim(),
        gender: gender || undefined,
        birth: buildBirth(),
        passed: passed || undefined,
      }

      const known = existing?.id ?? createdId.current
      const links =
        !known && kind && other
          ? [
              { kind, otherId: other },
              ...(secondParent && bothParents ? [{ kind, otherId: secondParent.id }] : []),
            ]
          : []
      const saved = known
        ? await repo.people.updatePerson(known, draft)
        : await repo.people.createLinkedPerson(
            draft,
            links.map((l) => (newId: string) => linkDraft(l.kind, newId, l.otherId)),
          )
      createdId.current = saved.id
      await repo.groups.moveHome(saved.id, householdsOf(saved.id)[0]?.id, homeId || undefined)

      if (photoFile) {
        const old = [...saved.photoIds]
        await repo.media.attachPhoto(saved.id, photoFile)
        for (const pid of old) await repo.media.removePhoto(saved.id, pid)
      } else if (dropPhoto) await repo.media.clearPersonPhotos(saved.id)

      if (recorder.result) {
        const { blob, mime, durationMs } = recorder.result
        await repo.media.setPersonAudio(saved.id, blob, mime, durationMs)
      } else if (dropAudio && saved.audioId) await repo.media.removePersonAudio(saved.id)

      navigate(`/p/${saved.id}`, { replace: true })
    })

  const remove = () => {
    if (!existing) return
    if (!confirm(`Delete ${existing.firstName}? Their photo, notes and family links go too. This can’t be undone.`)) return
    void run(async () => {
      await repo.people.deletePerson(existing.id)
      navigate('/everyone', { replace: true })
    })
  }

  const hasPhoto = Boolean(existing?.photoIds.length) && !dropPhoto
  const hasAudio = Boolean(existing?.audioId) && !dropAudio

  return (
    <FormPage
      title={existing ? (isMe ? 'About you' : existing.firstName) : 'Someone new'}
      onSave={save}
      busy={busy}
      loading={loading}
      notFound={Boolean(id && !loading && !existing)}
      error={error}
      foot={existing && !isMe && <Quiet onClick={remove}>Delete {existing.firstName}</Quiet>}
    >
      <Field label="First name">{input('firstName', { className: 'field text-[1.6rem] font-medium' })}</Field>

      {!existing && (
        <fieldset>
          <legend className="text-[15px] text-soft">Who are they?</legend>
          <div className="flex flex-wrap items-center gap-x-3">
            <span>The</span>
            <Select
              aria-label="Relation"
              className="field !w-auto"
              value={kind}
              onChange={(e) => setKind(e.target.value as LinkKind | '')}
            >
              <option value="">choose…</option>
              {LINK_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </Select>
            <span>of</span>
            <PersonSelect value={other} onChange={setOfId} includeMe />
          </div>
          {secondParent && (
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-ink"
                checked={bothParents}
                onChange={(e) => setBothParents(e.target.checked)}
              />
              {secondParent.isMe ? 'Your child too' : `${secondParent.firstName}’s child too`}
            </label>
          )}
        </fieldset>
      )}

      {existing && (
        <QuietLink to={`/p/${existing.id}/relationships`} className="!mt-3">
          {isMe ? 'Your family links' : 'Family links'}
        </QuietLink>
      )}

      {!isMe && <Field label="What you call them">{input('addressAs', { placeholder: 'Khala, Bhai' })}</Field>}

      <Field label="He, she or they" hint="Picks words like “aunt” or “her husband”.">
        <Select value={gender} onChange={(e) => setGender(e.target.value as Gender | '')}>
          <option value="">Not said</option>
          <option value="female">She</option>
          <option value="male">He</option>
          <option value="other">They</option>
        </Select>
      </Field>

      <div className="grid grid-cols-2 gap-5">
        <Field label="Age">
          <Select
            value={birthMode}
            onChange={(e) => {
              setBirthMode(e.target.value as BirthMode)
              setBirthValue('')
            }}
          >
            <option value="unknown">Don’t know</option>
            <option value="date">Birthday</option>
            <option value="year">Birth year</option>
            <option value="approx">Rough age now</option>
          </Select>
        </Field>
        {birthMode !== 'unknown' && (
          <Field label={birthMode === 'date' ? 'Birthday' : birthMode === 'year' ? 'Year' : 'About'}>
            <TextInput
              type={birthMode === 'date' ? 'date' : 'number'}
              inputMode={birthMode === 'date' ? undefined : 'numeric'}
              min={birthMode === 'approx' ? 0 : undefined}
              value={birthValue}
              onChange={(e) => setBirthValue(e.target.value)}
            />
          </Field>
        )}
      </div>

      <div>
        <span className="block text-[15px] text-soft">Photo</span>
        {photoPreview ? (
          <img src={photoPreview} alt="" className="my-2 size-40 rounded-full object-cover" />
        ) : (
          existing && hasPhoto && <Face person={existing} size="lg" className="my-2" />
        )}
        <div className="flex gap-6">
          <label className="quiet cursor-pointer focus-within:outline-2">
            {photoFile || hasPhoto ? 'Change photo' : 'Add a photo'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) setPhotoFile(file)
                e.target.value = ''
              }}
            />
          </label>
          {(photoFile || hasPhoto) && (
            <Quiet onClick={() => (photoFile ? setPhotoFile(null) : setDropPhoto(true))}>Remove</Quiet>
          )}
        </div>
      </div>

      {!isMe && <Field label="A trick to remember the name">{input('memoryHook', { placeholder: 'Zara, like the shop' })}</Field>}
      <Field label="How to say it">{input('pronunciation', { placeholder: 'ZAH-ra' })}</Field>
      <div className="!mt-2 flex flex-wrap items-center gap-x-6">
        {recorder.recording ? (
          <Quiet onClick={recorder.stop}>Stop recording</Quiet>
        ) : (
          <Quiet onClick={() => void recorder.start()}>
            {recorder.result || hasAudio ? 'Record it again' : 'Record it'}
          </Quiet>
        )}
        {(recorder.result || hasAudio) && !recorder.recording && (
          <>
            <span className="text-soft">{recorder.result ? 'Recorded' : 'Has a recording'}</span>
            <Quiet onClick={() => (recorder.result ? recorder.reset() : setDropAudio(true))}>Remove</Quiet>
          </>
        )}
        <Problem>{recorder.error}</Problem>
      </div>

      <details open={Boolean(existing)}>
        <summary className="quiet !flex">More about them</summary>
        <div className="mt-4 space-y-6">
          <div className="grid grid-cols-2 gap-5">
            <Field label="Last name">{input('lastName')}</Field>
            <Field label="Nickname">{input('nickname')}</Field>
          </div>
          {households.length > 0 && (
            <Field label="Lives at">
              <Select value={homeId} onChange={(e) => setHomeId(e.target.value)}>
                <option value="">No home here</option>
                {households.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <div className="grid grid-cols-2 gap-5">
            <Field label="City">{input('city')}</Field>
            <Field label="Area">{input('area')}</Field>
          </div>
          <Field label="Work">{input('work')}</Field>
          <Field label="School">{input('school')}</Field>
          {!isMe && (
            <>
              <Field label="Last time you saw them">{input('lastMetAt', { type: 'date', max: today() })}</Field>
              <Field label="Your own words for who they are" hint="Leave empty and Apne works it out.">
                {input('relationOverride')}
              </Field>
            </>
          )}
          <Field label="Notes">
            <TextArea value={text.notes} onChange={(e) => setText({ ...text, notes: e.target.value })} />
          </Field>
          {existing && !isMe && (
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 accent-ink"
                checked={passed}
                onChange={(e) => setPassed(e.target.checked)}
              />
              Has passed away
            </label>
          )}
          {existing && <NewsList personId={existing.id} />}
        </div>
      </details>
    </FormPage>
  )
}

/** News kept earlier, so a wrong line can be taken out. */
function NewsList({ personId }: { personId: string }) {
  const events = useLiveQuery(() => repo.lifeEvents.timelineFor(personId), [personId])
  const { busy, error, run } = useSubmit()
  const list = (events ?? []).filter((e) => e.note)
  if (!list.length) return null
  return (
    <div>
      <p className="text-[15px] text-soft">News</p>
      <ul>
        {list.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-4 border-t border-line">
            <span className="py-2">{e.note}</span>
            <Quiet
              disabled={busy}
              aria-label={`Remove “${e.note}”`}
              onClick={() => {
                if (confirm(`Remove “${e.note}”? Family links stay as they are.`))
                  void run(() => repo.lifeEvents.deleteLifeEvent(e.id))
              }}
            >
              Remove
            </Quiet>
          </li>
        ))}
      </ul>
      <Problem>{error}</Problem>
    </div>
  )
}
