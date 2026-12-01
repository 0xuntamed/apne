import { Camera, Mic, Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { useRecorder } from '@/app/useRecorder'
import { Avatar } from '@/components/Avatar'
import { TopBar } from '@/components/TopBar'
import { Button, Field, Select, TextArea, TextInput } from '@/components/ui'
import { repo } from '@/db'
import type { Birth, Gender, PersonDraft } from '@/models'

type BirthMode = 'unknown' | 'date' | 'year' | 'approx'

export function PersonEditScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { peopleById } = useData()
  const existing = id ? peopleById.get(id) : undefined

  const [firstName, setFirstName] = useState(existing?.firstName ?? '')
  const [lastName, setLastName] = useState(existing?.lastName ?? '')
  const [nickname, setNickname] = useState(existing?.nickname ?? '')
  const [addressAs, setAddressAs] = useState(existing?.addressAs ?? '')
  const [pronunciation, setPronunciation] = useState(existing?.pronunciation ?? '')
  const [gender, setGender] = useState<Gender | ''>(existing?.gender ?? '')
  const [city, setCity] = useState(existing?.city ?? '')
  const [area, setArea] = useState(existing?.area ?? '')
  const [work, setWork] = useState(existing?.work ?? '')
  const [school, setSchool] = useState(existing?.school ?? '')
  const [lastMetAt, setLastMetAt] = useState(existing?.lastMetAt ?? '')
  const [memoryHook, setMemoryHook] = useState(existing?.memoryHook ?? '')
  const [relationOverride, setRelationOverride] = useState(
    existing?.relationOverride ?? '',
  )
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const [birthMode, setBirthMode] = useState<BirthMode>(
    existing?.birth?.kind ?? 'unknown',
  )
  const [birthDate, setBirthDate] = useState(
    existing?.birth?.kind === 'date' ? existing.birth.date : '',
  )
  const [birthYear, setBirthYear] = useState(
    existing?.birth?.kind === 'year' ? String(existing.birth.year) : '',
  )
  const [approxAge, setApproxAge] = useState(
    existing?.birth?.kind === 'approx' ? String(existing.birth.approxAge) : '',
  )
  const [approxAsOf, setApproxAsOf] = useState(
    existing?.birth?.kind === 'approx' ? existing.birth.asOf : '',
  )

  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const photoPreview = usePreview(photoFile)
  const fileInput = useRef<HTMLInputElement>(null)
  const recorder = useRecorder()

  const [busy, setBusy] = useState(false)

  const buildBirth = (): Birth | undefined => {
    if (birthMode === 'date' && birthDate) return { kind: 'date', date: birthDate }
    if (birthMode === 'year' && birthYear)
      return { kind: 'year', year: Number(birthYear) }
    if (birthMode === 'approx' && approxAge && approxAsOf)
      return { kind: 'approx', approxAge: Number(approxAge), asOf: approxAsOf }
    return undefined
  }

  const save = async () => {
    if (!firstName.trim()) return
    setBusy(true)
    try {
      const draft: PersonDraft = {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        nickname: nickname.trim() || undefined,
        addressAs: addressAs.trim() || undefined,
        pronunciation: pronunciation.trim() || undefined,
        gender: gender || undefined,
        birth: buildBirth(),
        city: city.trim() || undefined,
        area: area.trim() || undefined,
        work: work.trim() || undefined,
        school: school.trim() || undefined,
        lastMetAt: lastMetAt || undefined,
        memoryHook: memoryHook.trim() || undefined,
        relationOverride: relationOverride.trim() || undefined,
        notes: notes.trim() || undefined,
      }

      const saved = existing
        ? await repo.people.updatePerson(existing.id, draft)
        : await repo.people.createPerson(draft)

      if (photoFile) {
        for (const pid of saved.photoIds) await repo.media.removePhoto(saved.id, pid)
        await repo.media.attachPhoto(saved.id, photoFile)
      }
      if (recorder.result) {
        await repo.media.setPersonAudio(
          saved.id,
          recorder.result.blob,
          recorder.result.mime,
          recorder.result.durationMs,
        )
      }

      navigate(`/p/${saved.id}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-12">
      <TopBar
        back
        title={existing ? 'Edit person' : 'Add person'}
        right={
          <Button
            onClick={save}
            disabled={busy || !firstName.trim()}
            className="!px-4 !py-1.5"
          >
            Save
          </Button>
        }
      />

      {/* Photo */}
      <div className="mb-5 flex flex-col items-center">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="relative"
        >
          {photoPreview ? (
            <img
              src={photoPreview}
              alt=""
              className="h-24 w-24 rounded-full object-cover"
            />
          ) : (
            <Avatar person={existing ?? { firstName, lastName, photoIds: [] }} size="xl" />
          )}
          <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white ring-2 ring-paper">
            <Camera size={16} />
          </span>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name">
            <TextInput
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Last name">
            <TextInput value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Nickname">
            <TextInput value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </Field>
          <Field label="What you call them" hint="Bhai, Khala, Chacha…">
            <TextInput value={addressAs} onChange={(e) => setAddressAs(e.target.value)} />
          </Field>
        </div>

        <Field label="Pronunciation" hint="How the name sounds, e.g. ZAH-ra">
          <TextInput
            value={pronunciation}
            onChange={(e) => setPronunciation(e.target.value)}
          />
        </Field>

        <RecorderRow recorder={recorder} hasExisting={Boolean(existing?.audioId)} />

        <Field label="Gender" hint="Only used to pick relation words">
          <Select value={gender} onChange={(e) => setGender(e.target.value as Gender | '')}>
            <option value="">Unspecified</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
        </Field>

        {/* Birth */}
        <Field label="Birthday / age">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(['unknown', 'date', 'year', 'approx'] as BirthMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setBirthMode(m)}
                className={`rounded-full px-3 py-1 text-xs capitalize ${
                  birthMode === m
                    ? 'bg-brand text-white'
                    : 'bg-surface-muted text-muted'
                }`}
              >
                {m === 'approx' ? 'approx age' : m}
              </button>
            ))}
          </div>
          {birthMode === 'date' && (
            <TextInput
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          )}
          {birthMode === 'year' && (
            <TextInput
              type="number"
              inputMode="numeric"
              placeholder="e.g. 1994"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
            />
          )}
          {birthMode === 'approx' && (
            <div className="grid grid-cols-2 gap-2">
              <TextInput
                type="number"
                placeholder="Age"
                value={approxAge}
                onChange={(e) => setApproxAge(e.target.value)}
              />
              <TextInput
                type="date"
                value={approxAsOf}
                onChange={(e) => setApproxAsOf(e.target.value)}
              />
            </div>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="City">
            <TextInput value={city} onChange={(e) => setCity(e.target.value)} />
          </Field>
          <Field label="Area">
            <TextInput value={area} onChange={(e) => setArea(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Work">
            <TextInput value={work} onChange={(e) => setWork(e.target.value)} />
          </Field>
          <Field label="School">
            <TextInput value={school} onChange={(e) => setSchool(e.target.value)} />
          </Field>
        </div>

        <Field label="Last met" hint="The last time you saw them">
          <TextInput
            type="date"
            value={lastMetAt}
            onChange={(e) => setLastMetAt(e.target.value)}
          />
        </Field>

        <Field label="Memory hook" hint="Zara, like the store">
          <TextInput value={memoryHook} onChange={(e) => setMemoryHook(e.target.value)} />
        </Field>

        <Field label="Relation label override" hint="Leave blank to auto-compute">
          <TextInput
            value={relationOverride}
            onChange={(e) => setRelationOverride(e.target.value)}
          />
        </Field>

        <Field label="Notes">
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </div>
  )
}

function RecorderRow({
  recorder,
  hasExisting,
}: {
  recorder: ReturnType<typeof useRecorder>
  hasExisting: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      {recorder.recording ? (
        <Button variant="danger" onClick={recorder.stop}>
          <Square size={14} /> Stop
        </Button>
      ) : (
        <Button variant="soft" onClick={recorder.start}>
          <Mic size={14} />
          {recorder.result ? 'Re-record' : 'Record name'}
        </Button>
      )}
      {recorder.result && (
        <>
          <span className="text-xs text-accent">Recorded ✓</span>
          <button onClick={recorder.reset} aria-label="Discard recording">
            <X size={16} className="text-muted" />
          </button>
        </>
      )}
      {!recorder.result && hasExisting && (
        <span className="text-xs text-muted">Existing clip kept</span>
      )}
      {recorder.error && <span className="text-xs text-red-500">{recorder.error}</span>}
    </div>
  )
}

function usePreview(file: File | null): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!file) {
      setUrl(undefined)
      return
    }
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return url
}
