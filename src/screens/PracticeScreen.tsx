import { PartyPopper, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { usePhotoUrl } from '@/app/useObjectUrl'
import { Avatar } from '@/components/Avatar'
import { TopBar } from '@/components/TopBar'
import { Button, Chip, EmptyState } from '@/components/ui'
import { repo } from '@/db'
import { derivePrompt, neededCards, type Prompt } from '@/domain/practice'
import { today, type ReviewCard, type ReviewGrade } from '@/models'

export function PracticeScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const visitId = params.get('visit') ?? undefined
  const { people, peopleById, households, graph, meId } = useData()
  const now = today()

  const [queue, setQueue] = useState<ReviewCard[]>([])
  const [index, setIndex] = useState(0)
  const [reviewed, setReviewed] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [ready, setReady] = useState(false)
  const started = useRef(false)

  const deps = useMemo(
    () => (graph && meId ? { graph, peopleById, meId } : undefined),
    [graph, peopleById, meId],
  )

  useEffect(() => {
    if (started.current || !deps) return
    started.current = true
    void (async () => {
      await repo.reviewCards.ensureCards(
        neededCards(people, deps.graph, deps.meId),
        now,
      )

      // Resolve visit attendees to push to the front / cram before a visit.
      let attendees: Set<string> | undefined
      if (visitId) {
        const visit = await repo.visits.getVisit(visitId)
        if (visit) {
          attendees = new Set(visit.personIds)
          for (const hid of visit.householdIds) {
            households
              .find((h) => h.id === hid)
              ?.memberIds.forEach((m) => attendees!.add(m))
          }
        }
      }

      const due = await repo.reviewCards.dueCards(now)
      let cards = due
      if (attendees) {
        const all = await repo.reviewCards.allCards()
        const dueIds = new Set(due.map((c) => c.id))
        const extraVisit = all.filter(
          (c) => attendees!.has(c.personId) && !dueIds.has(c.id),
        )
        const inVisit = (c: ReviewCard) => attendees!.has(c.personId)
        cards = [
          ...due.filter(inVisit),
          ...extraVisit,
          ...due.filter((c) => !inVisit(c)),
        ]
      }

      // Drop cards that can't be answered from current data.
      const usable = cards.filter((c) => {
        const p = derivePrompt({ personId: c.personId, kind: c.kind }, deps)
        return p && !p.empty
      })

      setQueue(usable)
      setReady(true)
    })()
  }, [deps, people, households, now, visitId])

  const card = queue[index]
  const prompt: Prompt | null =
    card && deps ? derivePrompt({ personId: card.personId, kind: card.kind }, deps) : null

  const grade = async (g: ReviewGrade) => {
    if (!card) return
    await repo.reviewCards.applyReview(card.id, g, now)
    if (g === 0) setQueue((q) => [...q, card]) // forgotten → see it again this session
    setReviewed((r) => r + 1)
    setShowAnswer(false)
    setIndex((i) => i + 1)
  }

  if (!ready) {
    return (
      <div className="mx-auto max-w-md px-4">
        <TopBar back title="Practice" />
        <p className="py-10 text-center text-sm text-muted">Shuffling cards…</p>
      </div>
    )
  }

  const total = queue.length
  const remaining = total - index

  if (!card || remaining <= 0) {
    return (
      <div className="mx-auto max-w-md px-4">
        <TopBar back title="Practice" />
        <EmptyState
          title={reviewed > 0 ? 'All done for now' : 'Nothing due'}
          icon={reviewed > 0 ? <PartyPopper size={30} /> : <Sparkles size={30} />}
        >
          {reviewed > 0
            ? `You reviewed ${reviewed} ${reviewed === 1 ? 'name' : 'names'}. Come back tomorrow to keep them fresh.`
            : 'Your names are all fresh. Check back later, or add people to practice.'}
        </EmptyState>
        <Button className="mx-auto mt-2 block" onClick={() => navigate(-1)}>
          Done
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col px-4">
      <TopBar back title="Practice" right={<span className="text-sm text-muted">{remaining} left</span>} />

      {/* progress bar */}
      <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${total ? (index / total) * 100 : 0}%` }}
        />
      </div>

      {prompt && (
        <div className="flex flex-1 flex-col">
          <Card prompt={prompt} showAnswer={showAnswer} />

          <div className="mt-auto pb-8 pt-6">
            {!showAnswer ? (
              <Button className="w-full !py-3" onClick={() => setShowAnswer(true)}>
                Show answer
              </Button>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                <GradeButton label="Again" tone="danger" onClick={() => grade(0)} />
                <GradeButton label="Hard" tone="soft" onClick={() => grade(1)} />
                <GradeButton label="Good" tone="primary" onClick={() => grade(2)} />
                <GradeButton label="Easy" tone="accent" onClick={() => grade(3)} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Card({ prompt, showAnswer }: { prompt: Prompt; showAnswer: boolean }) {
  const photoUrl = usePhotoUrl(prompt.photoId)
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-surface px-5 py-8 text-center">
      <Chip tone="neutral" className="mb-5 capitalize">
        {prompt.kind.replace(/-/g, ' ')}
      </Chip>

      {prompt.kind === 'face-to-name' && (
        <div className="mb-5">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt=""
              className="h-40 w-40 rounded-full object-cover"
            />
          ) : (
            <Avatar person={prompt.subject} size="xl" />
          )}
        </div>
      )}

      <p className="text-xl font-medium">{prompt.question}</p>

      {showAnswer && (
        <div className="mt-5 w-full border-t border-line pt-5">
          <p className="text-2xl font-semibold text-brand">{prompt.answer}</p>
          {prompt.answerSub && (
            <p className="mt-1 text-sm text-muted">{prompt.answerSub}</p>
          )}
        </div>
      )}
    </div>
  )
}

function GradeButton({
  label,
  tone,
  onClick,
}: {
  label: string
  tone: 'danger' | 'soft' | 'primary' | 'accent'
  onClick: () => void
}) {
  const tones = {
    danger: 'bg-red-500/10 text-red-500',
    soft: 'bg-surface-muted text-ink',
    primary: 'bg-brand text-white',
    accent: 'bg-accent/15 text-accent',
  }
  return (
    <button
      onClick={onClick}
      className={`rounded-xl py-3 text-sm font-medium ${tones[tone]}`}
    >
      {label}
    </button>
  )
}
