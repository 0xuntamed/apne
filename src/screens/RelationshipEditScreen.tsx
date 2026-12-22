import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useSubmit } from '@/app/useSubmit'
import { LINK_KINDS, linkDraft, type LinkKind } from '@/components/links'
import { Page } from '@/components/Page'
import { PersonSelect } from '@/components/PersonPicker'
import { Field, Problem, Quiet, QuietLink, Select, Solid, SubHeading } from '@/components/ui'
import { repo } from '@/db'
import { childTerm, parentTerm, partnerTerm, siblingTerm } from '@/domain/relationships/kinship'
import { cap } from '@/domain/wording'
import type { PartnerStatus, Relationship } from '@/models'

export function RelationshipEditScreen() {
  const { id = '' } = useParams()
  const { peopleById, loading } = useData()
  const person = peopleById.get(id)
  const edges = useLiveQuery(() => repo.relationships.edgesForPerson(id), [id])

  const [kind, setKind] = useState<LinkKind>('parent')
  const [otherId, setOtherId] = useState<string>()
  const [status, setStatus] = useState<PartnerStatus>('married')
  const { busy, error, run } = useSubmit()

  if (loading) return <Page back={`/p/${id}`} />
  if (!person) return <Page back="/everyone" title="That person is no longer here." />

  const whose = person.isMe ? 'your' : `${person.firstName}’s`
  const word = (e: Relationship): string => {
    const other = peopleById.get(e.fromId === id ? e.toId : e.fromId)
    if (e.type === 'parent')
      return e.toId === id ? parentTerm(other?.gender) : childTerm(other?.gender)
    if (e.type === 'partner') return partnerTerm(e.status, other?.gender)
    return e.type === 'sibling' ? siblingTerm(other?.gender) : 'friend'
  }

  return (
    <Page
      back={`/p/${id}`}
      title={`${cap(whose)} family links`}
      foot={<QuietLink to={`/add?of=${id}`}>Add someone new to the family</QuietLink>}
    >
      {edges?.length ? (
        <ul className="mt-5">
          {edges.map((e) => {
            const other = peopleById.get(e.fromId === id ? e.toId : e.fromId)
            if (!other) return null
            const name = other.isMe ? 'You' : other.firstName
            return (
              <li key={e.id} className="flex items-center justify-between gap-4 border-t border-line">
                <span className="py-2">
                  {name}, {whose} {word(e)}
                </span>
                <Quiet
                  disabled={busy}
                  aria-label={`Remove ${name}`}
                  onClick={() => {
                    if (confirm(`Remove this link? ${name} and ${person.isMe ? 'you' : person.firstName} both stay.`))
                      void run(() => repo.relationships.removeRelationship(e.id))
                  }}
                >
                  Remove
                </Quiet>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-5 text-soft">None yet.</p>
      )}

      <SubHeading>Add a link</SubHeading>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => {
            if (!otherId) throw new Error('Choose someone first.')
            await repo.relationships.addRelationship(linkDraft(kind, otherId, id, status))
            setOtherId(undefined)
          })
        }}
      >
        <div className="flex flex-wrap items-center gap-x-3">
          <PersonSelect value={otherId} onChange={setOtherId} exclude={[id]} includeMe />
          <label className="flex items-center gap-3">
            <span>
              {otherId && peopleById.get(otherId)?.isMe ? 'are' : 'is'} {whose}
            </span>
            <Select
              aria-label="Relation"
              className="field !w-auto"
              value={kind}
              onChange={(e) => setKind(e.target.value as LinkKind)}
            >
              {LINK_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </Select>
          </label>
        </div>
        {kind === 'partner' && (
          <Field label="Are they">
            <Select value={status} onChange={(e) => setStatus(e.target.value as PartnerStatus)}>
              <option value="married">Married</option>
              <option value="engaged">Engaged</option>
              <option value="partner">Together</option>
              <option value="separated">Separated</option>
            </Select>
          </Field>
        )}
        {kind === 'sibling' && (
          <p className="text-[15px] text-soft">
            If their parents are here, Apne already knows. This is for when they aren’t.
          </p>
        )}
        <Problem>{error}</Problem>
        <Solid type="submit" disabled={busy}>
          Add link
        </Solid>
      </form>
    </Page>
  )
}
