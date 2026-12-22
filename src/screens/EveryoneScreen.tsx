import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useToday } from '@/app/useToday'
import { Face } from '@/components/Face'
import { Page } from '@/components/Page'
import { Quiet, QuietLink } from '@/components/ui'
import { arrange, type Listed } from '@/domain/homes'
import { plain, whoIs } from '@/domain/wording'

export function EveryoneScreen() {
  const data = useData()
  const { people, households, circles, peopleById, loading, search } = data
  const now = useToday()
  const [q, setQ] = useState('')
  if (loading) return <Page back="/" />

  const gone = people.filter((p) => p.passed && !p.isMe)
  const here = (ids: string[]) => ids.filter((id) => peopleById.get(id) && !peopleById.get(id)!.passed)

  // Homes first, then circles of people who have no home here, then the rest.
  const listed = new Set<string>()
  const take = (ids: string[]) => {
    const mine = arrange(here(ids).filter((id) => !listed.has(id)), data, now)
    mine.forEach((x) => listed.add(x.person.id))
    return mine
  }
  const homes = households.map((h) => ({ key: h.id, title: h.name, edit: `/household/${h.id}/edit`, list: take(h.memberIds) }))
  const rings = circles.map((c) => ({ key: c.id, title: c.name, edit: `/circle/${c.id}/edit`, list: take(c.memberIds) }))
  const rest = take(people.map((p) => p.id))
  const found = q.trim()
    ? search(q).filter((p) => !p.isMe).map((p) => ({ person: p, near: plain(whoIs(p, data, now)) }))
    : undefined

  return (
    <Page
      back="/"
      title="Everyone"
      corner={<QuietLink to="/add">Add someone</QuietLink>}
      foot={
        <>
          <QuietLink to="/visits">Visits</QuietLink>
          <QuietLink to="/settings">Settings</QuietLink>
        </>
      }
    >
      <input
        className="field mt-4"
        type="search"
        aria-label="Find someone"
        placeholder="Name, relation or city"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {found ? (
        found.length ? (
          <div className="mt-4">
            <Rows list={found} />
          </div>
        ) : (
          <div className="mt-6">
            <p>No one matches that.</p>
            <Quiet onClick={() => setQ('')}>Show everyone</Quiet>
          </div>
        )
      ) : (
        <>
          {[...homes, ...rings].map((g) => (
            <Group key={g.key} title={g.title} edit={g.edit}>
              {g.list.length ? <Rows list={g.list} /> : null}
            </Group>
          ))}
          {rest.length > 0 && (
            <Group title={homes.length + rings.length ? 'No home yet' : 'Your people'}>
              <Rows list={rest} />
            </Group>
          )}
          {gone.length > 0 && (
            <Group title="Remembered">
              <Rows list={gone.map((p) => ({ person: p, near: plain(whoIs(p, data, now)) }))} />
            </Group>
          )}
          {people.length > 1 ? (
            <div className="mt-8 flex flex-wrap gap-x-7">
              <QuietLink to="/household/new">Add a home</QuietLink>
              <QuietLink to="/circle/new">Add a circle of friends</QuietLink>
            </div>
          ) : (
            <p className="mt-6 text-soft">Nobody here yet.</p>
          )}
        </>
      )}
    </Page>
  )
}

function Group({ title, edit, children }: { title: string; edit?: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <div className="flex min-h-11 items-center justify-between gap-4 text-soft">
        <h2 className="font-normal">{title}</h2>
        {edit && (
          <QuietLink to={edit} aria-label={`Change ${title}`} className="text-[15px]">
            Change
          </QuietLink>
        )}
      </div>
      {children}
    </section>
  )
}

function Rows({ list }: { list: Listed[] }) {
  return (
    <ul>
      {list.map(({ person, near }) => (
        <li key={person.id}>
          <Link to={`/p/${person.id}`} className="row !items-center">
            <span className="flex min-w-0 items-center gap-3">
              <Face person={person} size="sm" />
              <span className="text-[1.6rem] font-medium leading-tight">{person.firstName}</span>
            </span>
            <span className="max-w-[55%] text-right text-[15px] leading-snug text-soft">{near}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
