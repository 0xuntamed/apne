import { useState } from 'react'
import { useToday } from '@/app/useToday'
import { useVisitHomes } from '@/app/useVisit'
import { Page } from '@/components/Page'
import { QuietLink, SubHeading } from '@/components/ui'
import { ageWords, isChild } from '@/domain/wording'
import type { Visit } from '@/models'

/**
 * In the room: names only, for a glance. Nothing on it says what the app is
 * for, or that there is anyone you haven't met.
 */
export function RoomScreen({ visit, back }: { visit: Visit; back?: boolean }) {
  const now = useToday()
  const { groups, all } = useVisitHomes(visit)
  const [open, setOpen] = useState<string>()

  // Show what you'd say out loud, unless two people share it.
  const spoken = (id: string) => {
    const p = all.find((x) => x.id === id)!
    const shared = all.filter((x) => x.addressAs === p.addressAs).length > 1
    return p.addressAs && !shared ? p.addressAs : p.firstName
  }

  return (
    <Page
      ground="room"
      back={back && '/visits'}
      corner={back && <QuietLink to={`/visit/${visit.id}/edit`}>Change</QuietLink>}
      foot={
        <>
          <QuietLink to={`/visit/${visit.id}/home`} className="text-soft">
            On the way home
          </QuietLink>
          <QuietLink to="/everyone" className="text-soft">
            Everyone
          </QuietLink>
        </>
      }
    >
      {groups.map((g) => (
        <section key={g.household?.id ?? g.title} className="first-of-type:-mt-6">
          <SubHeading>{g.title}</SubHeading>
          <ul>
            {g.people.map(({ person, near }) => {
              const name = spoken(person.id)
              const isOpen = open === person.id
              const detail = [
                name === person.firstName ? '' : person.firstName,
                name === person.firstName ? near : near.replace(/^(Your|Her|His|Their) /, (w) => w.toLowerCase()),
                isChild(person, now) ? ageWords(person.birth, now) : '',
              ].filter(Boolean)
              return (
                <li key={person.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? undefined : person.id)}
                    className="flex min-h-12 w-full flex-wrap items-baseline justify-between gap-x-4 py-1 text-left"
                  >
                    <span className="text-[1.75rem] font-medium leading-tight">{name}</span>
                    {isOpen && <span className="text-[15px] text-soft">{detail.join(', ')}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {all.length === 0 && (
        <QuietLink to={`/visit/${visit.id}/edit`}>Say who you’re visiting</QuietLink>
      )}
    </Page>
  )
}
