import { Baby, HeartHandshake, NotebookPen, UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { PersonSelect } from '@/components/PersonPicker'
import { TopBar } from '@/components/TopBar'
import { Button, Field, Select, TextInput } from '@/components/ui'
import { repo } from '@/db'
import {
  lifeEventTypeSchema,
  type Gender,
  type LifeEventType,
  type PartnerStatus,
} from '@/models'

type Mode = 'menu' | 'baby' | 'couple' | 'note'

export function CaptureScreen() {
  const [mode, setMode] = useState<Mode>('menu')
  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-12">
      <TopBar
        back={mode === 'menu' ? '/' : undefined}
        title="Quick update"
        {...(mode !== 'menu'
          ? { right: <button onClick={() => setMode('menu')} className="text-sm text-brand">Back</button> }
          : {})}
      />
      {mode === 'menu' && <Menu onPick={setMode} />}
      {mode === 'baby' && <BabyFlow />}
      {mode === 'couple' && <CoupleFlow />}
      {mode === 'note' && <NoteFlow />}
    </div>
  )
}

function Menu({ onPick }: { onPick: (m: Mode) => void }) {
  const navigate = useNavigate()
  const Item = ({
    icon,
    title,
    desc,
    onClick,
  }: {
    icon: ReactNode
    title: string
    desc: string
    onClick: () => void
  }) => (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-card border border-line bg-surface p-4 text-left"
    >
      <span className="text-brand">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted">{desc}</span>
      </span>
    </button>
  )
  return (
    <div className="space-y-2.5">
      <Item
        icon={<Baby size={22} />}
        title="New baby"
        desc="Adds the child and links the parents"
        onClick={() => onPick('baby')}
      />
      <Item
        icon={<HeartHandshake size={22} />}
        title="Marriage or engagement"
        desc="Links two people as partners"
        onClick={() => onPick('couple')}
      />
      <Item
        icon={<NotebookPen size={22} />}
        title="Life note"
        desc="Moved, new job, school, anything"
        onClick={() => onPick('note')}
      />
      <Item
        icon={<UserPlus size={22} />}
        title="Add a full person"
        desc="The complete form"
        onClick={() => navigate('/add')}
      />
    </div>
  )
}

function BabyFlow() {
  const navigate = useNavigate()
  const [p1, setP1] = useState<string>()
  const [p2, setP2] = useState<string>()
  const [name, setName] = useState('')
  const [gender, setGender] = useState<Gender | ''>('')
  const [dob, setDob] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!name.trim() || !p1) return
    setBusy(true)
    try {
      const child = await repo.people.createPerson({
        firstName: name.trim(),
        gender: gender || undefined,
        birth: dob ? { kind: 'date', date: dob } : undefined,
      })
      for (const parent of [p1, p2].filter(Boolean) as string[]) {
        await repo.relationships.addRelationship({
          type: 'parent',
          fromId: parent,
          toId: child.id,
        })
      }
      await repo.lifeEvents.createLifeEvent({
        personIds: [child.id],
        type: 'born',
        date: dob || undefined,
        note: `${name.trim()} was born.`,
      })
      navigate(`/p/${child.id}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Parent">
        <PersonSelect value={p1} onChange={setP1} exclude={p2 ? [p2] : []} />
      </Field>
      <Field label="Other parent (optional)">
        <PersonSelect value={p2} onChange={setP2} exclude={p1 ? [p1] : []} />
      </Field>
      <Field label="Baby’s name">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Rayan" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Gender">
          <Select value={gender} onChange={(e) => setGender(e.target.value as Gender | '')}>
            <option value="">Unspecified</option>
            <option value="female">Girl</option>
            <option value="male">Boy</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Born on">
          <TextInput type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
        </Field>
      </div>
      <Button onClick={save} disabled={busy || !name.trim() || !p1} className="w-full">
        Add {name.trim() || 'baby'}
      </Button>
    </div>
  )
}

function CoupleFlow() {
  const navigate = useNavigate()
  const [a, setA] = useState<string>()
  const [b, setB] = useState<string>()
  const [status, setStatus] = useState<PartnerStatus>('married')
  const [since, setSince] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!a || !b) return
    setBusy(true)
    try {
      await repo.relationships.addRelationship({
        type: 'partner',
        fromId: a,
        toId: b,
        status,
        since: since || undefined,
      })
      await repo.lifeEvents.createLifeEvent({
        personIds: [a, b],
        type: 'married',
        date: since || undefined,
        note: status === 'engaged' ? 'Got engaged.' : 'Got married.',
      })
      navigate(`/p/${a}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Person">
        <PersonSelect value={a} onChange={setA} exclude={b ? [b] : []} />
      </Field>
      <Field label="Partner">
        <PersonSelect value={b} onChange={setB} exclude={a ? [a] : []} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as PartnerStatus)}>
            <option value="married">Married</option>
            <option value="engaged">Engaged</option>
            <option value="partner">Partner</option>
          </Select>
        </Field>
        <Field label="Since">
          <TextInput type="date" value={since} onChange={(e) => setSince(e.target.value)} />
        </Field>
      </div>
      <Button onClick={save} disabled={busy || !a || !b} className="w-full">
        Link them
      </Button>
    </div>
  )
}

function NoteFlow() {
  const navigate = useNavigate()
  const [person, setPerson] = useState<string>()
  const [type, setType] = useState<LifeEventType>('moved')
  const [note, setNote] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!person) return
    setBusy(true)
    try {
      await repo.lifeEvents.createLifeEvent({
        personIds: [person],
        type,
        date: date || undefined,
        note: note.trim() || undefined,
      })
      navigate(`/p/${person}`, { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Who">
        <PersonSelect value={person} onChange={setPerson} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Kind">
          <Select value={type} onChange={(e) => setType(e.target.value as LifeEventType)}>
            {lifeEventTypeSchema.options.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="When">
          <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Note">
        <TextInput
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Moved to Karachi for a new job"
        />
      </Field>
      <Button onClick={save} disabled={busy || !person} className="w-full">
        Save update
      </Button>
    </div>
  )
}
