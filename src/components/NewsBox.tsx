import { useState, type ReactNode } from 'react'
import { useData } from '@/app/dataContext'
import { useSubmit } from '@/app/useSubmit'
import { repo } from '@/db'
import type { Kept } from '@/db/repositories/news'
import { asNote, describeReading, readNews, type Reading } from '@/domain/news'
import { plain, whoIs } from '@/domain/wording'
import { today } from '@/models'
import { Problem, Quiet } from './ui'

interface KeptLine {
  line: string
  kept: Kept
}

/**
 * Tell Apne something in one sentence. It says back what it understood, and
 * nothing is saved until you agree. Anything kept can be taken back.
 */
export function NewsBox({
  example,
  onCountChange,
  extra,
}: {
  example: string
  onCountChange?: (n: number) => void
  /** An extra choice beside a kept line, for someone new. */
  extra?: (newPersonId: string) => ReactNode
}) {
  const data = useData()
  const { people, peopleById, graph } = data
  const now = today()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState(false)
  const [picks, setPicks] = useState<Record<string, string>>({})
  const [lines, setLines] = useState<KeptLine[]>([])
  const { busy, error, run } = useSubmit()

  const nameOf = (id: string) => peopleById.get(id)?.firstName ?? 'someone'
  const result = asked && text.trim() ? readNews(text, { people, graph, picks }) : undefined
  const say = (r: Reading) =>
    describeReading(r, nameOf, r.kind === 'passed' ? peopleById.get(r.personId) : undefined)

  const update = (next: KeptLine[]) => {
    setLines(next)
    onCountChange?.(next.length)
  }
  const reset = () => {
    setText('')
    setAsked(false)
    setPicks({})
  }

  const keep = (r: Reading) =>
    void run(async () => {
      const line = r.kind === 'note' ? `${r.text}.` : say(r)
      const kept = await repo.news.keepNews(r, now)
      update([{ line, kept }, ...lines])
      reset()
      document.getElementById('news')?.focus()
    })

  const undo = (item: KeptLine) =>
    void run(async () => {
      await repo.news.undoNews(item.kept)
      update(lines.filter((l) => l !== item))
    })

  return (
    <div>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) setAsked(true)
        }}
      >
        <label htmlFor="news" className="sr-only">
          What’s new
        </label>
        <input
          id="news"
          className="field text-[1.3rem]"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          placeholder={example}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setAsked(false)
            setPicks({})
          }}
        />
        {text.trim() && !result && <Quiet type="submit">Add this</Quiet>}
      </form>

      <div role="status">
        {result && 'ask' in result && (
          <WhoIsIt
            ids={result.ask.candidateIds}
            onPick={(id) => setPicks({ ...picks, [result.ask.word]: id })}
          />
        )}
        {result && 'reading' in result && (
          <div className="mt-6">
            <p className="text-soft">Apne understood</p>
            <p className="mt-1 text-[1.3rem] leading-snug">{say(result.reading)}</p>
            <div className="mt-2 flex flex-wrap gap-x-7">
              <Quiet disabled={busy} onClick={() => keep(result.reading)}>
                Keep it
              </Quiet>
              {result.alt && (
                <Quiet disabled={busy} onClick={() => keep(result.alt!)}>
                  Someone new
                </Quiet>
              )}
              {result.reading.kind !== 'note' && (
                <Quiet disabled={busy} onClick={() => keep(asNote(result.reading))}>
                  Only a note
                </Quiet>
              )}
            </div>
          </div>
        )}
      </div>
      <Problem>{error}</Problem>

      {lines.length > 0 && (
        <ul className="mt-7" aria-label="Kept">
          {lines.map((l) => (
            <li key={l.kept.eventId} className="border-t border-line py-2">
              <p>{l.line}</p>
              <div className="flex gap-6 text-[15px] text-soft">
                <Quiet disabled={busy} onClick={() => undo(l)}>
                  Undo
                </Quiet>
                {l.kept.newPersonId && extra?.(l.kept.newPersonId)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function WhoIsIt({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  const data = useData()
  const now = today()
  const list = (ids.length ? ids.map((id) => data.peopleById.get(id)!) : data.people)
    .filter((p) => p && !p.isMe)
    .sort((a, b) => a.firstName.localeCompare(b.firstName))
  return (
    <div className="mt-6">
      <p>{ids.length ? 'Which one?' : 'Who is this about?'}</p>
      {ids.length ? (
        <ul className="mt-2">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" className="row" onClick={() => onPick(p.id)}>
                <span>
                  {p.firstName} {p.lastName}
                </span>
                <span className="text-right text-[15px] text-soft">{plain(whoIs(p, data, now))}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap gap-x-5">
          {list.map((p) => (
            <Quiet key={p.id} onClick={() => onPick(p.id)}>
              {p.firstName}
            </Quiet>
          ))}
        </div>
      )}
    </div>
  )
}
