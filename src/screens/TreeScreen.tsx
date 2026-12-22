import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { Face } from '@/components/Face'
import { Page } from '@/components/Page'
import { buildFamilyTree, type TreeNode } from '@/domain/familyTree'

export function TreeScreen() {
  const { id = '' } = useParams()
  const { graph, peopleById, loading } = useData()
  const focus = peopleById.get(id)
  const tree = useMemo(
    () => (graph ? buildFamilyTree(id, graph, peopleById) : null),
    [graph, peopleById, id],
  )

  if (loading) return <Page back="/everyone" />
  if (!focus) return <Page back="/everyone" title="That person is no longer here." />
  return (
    <Page back={`/p/${id}`} title={`${focus.firstName}’s family`}>
      {tree ? (
        <div className="famtree -mx-6 mt-8 overflow-x-auto px-6 pb-6">
          <ul className="w-max min-w-full">
            <Branch node={tree} focusId={id} />
          </ul>
        </div>
      ) : (
        <p className="mt-6 text-soft">No parents, partner or children added yet.</p>
      )}
    </Page>
  )
}

function Branch({ node, focusId }: { node: TreeNode; focusId: string }) {
  return (
    <li>
      <div className="inline-flex gap-3 whitespace-nowrap px-2">
        {[node.person, ...node.partners].map((p) => (
          <Link
            key={p.id}
            to={`/p/${p.id}`}
            aria-current={p.id === focusId ? 'true' : undefined}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 px-1 ${
              p.id === focusId ? 'border-b-2 border-ink font-medium' : 'text-soft'
            }`}
          >
            <Face person={p} size="sm" />
            {p.isMe ? 'You' : p.firstName}
          </Link>
        ))}
      </div>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <Branch key={c.person.id} node={c} focusId={focusId} />
          ))}
        </ul>
      )}
    </li>
  )
}
