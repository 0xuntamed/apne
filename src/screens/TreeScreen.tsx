import { Heart } from 'lucide-react'
import { Fragment, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { Avatar } from '@/components/Avatar'
import { TopBar } from '@/components/TopBar'
import { EmptyState } from '@/components/ui'
import { buildFamilyTree, type TreeNode } from '@/domain/familyTree'
import type { Person } from '@/models'

export function TreeScreen() {
  const { id = '' } = useParams()
  const { graph, peopleById } = useData()
  const focus = peopleById.get(id)

  const tree = useMemo(
    () => (graph ? buildFamilyTree(id, graph, peopleById) : null),
    [graph, peopleById, id],
  )

  if (!focus) {
    return (
      <div className="mx-auto max-w-md px-4">
        <TopBar back="/people" title="Family tree" />
        <EmptyState title="Not found" />
      </div>
    )
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-10">
      <TopBar back={`/p/${id}`} title={`${focus.firstName}’s family`} />
      {!tree ? (
        <EmptyState title="No family links yet">
          Add parents, partners or children to see a tree.
        </EmptyState>
      ) : (
        <>
          <div className="famtree -mx-4 overflow-x-auto px-4 pb-4">
            <ul>
              <NodeLi node={tree} focusId={id} />
            </ul>
          </div>
          <p className="text-center text-xs text-muted">
            Tap anyone to open their card.
          </p>
        </>
      )}
    </div>
  )
}

function NodeLi({ node, focusId }: { node: TreeNode; focusId: string }) {
  return (
    <li>
      <CoupleBox node={node} focusId={focusId} />
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <NodeLi key={child.person.id} node={child} focusId={focusId} />
          ))}
        </ul>
      )}
    </li>
  )
}

function CoupleBox({ node, focusId }: { node: TreeNode; focusId: string }) {
  const members = [node.person, ...node.partners]
  return (
    <div className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-card border border-line bg-surface p-1.5 align-top">
      {members.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && <Heart size={12} className="mx-0.5 shrink-0 text-brand/60" />}
          <PersonChip person={p} focus={p.id === focusId} />
        </Fragment>
      ))}
    </div>
  )
}

function PersonChip({ person, focus }: { person: Person; focus: boolean }) {
  return (
    <Link
      to={`/p/${person.id}`}
      className={`flex w-16 flex-col items-center gap-1 rounded-xl p-1 ${
        focus ? 'bg-brand/10 ring-2 ring-brand' : ''
      }`}
    >
      <Avatar person={person} size="sm" />
      <span className="w-full truncate text-xs font-medium">
        {person.firstName}
      </span>
    </Link>
  )
}
