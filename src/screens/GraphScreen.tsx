import {
  Background,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force'
import { ChevronLeft } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '@/app/DataProvider'
import { Avatar } from '@/components/Avatar'
import type { Person } from '@/models'

const EDGE_COLOR = {
  parent: '#9a978f',
  partner: '#c2703d',
  friend: '#4f7d6b',
} as const

interface SimNode extends SimulationNodeDatum {
  id: string
}

function PersonNode({ data }: NodeProps) {
  const person = data.person as Person
  const isMe = data.isMe as boolean
  return (
    <div
      className={`flex w-16 flex-col items-center gap-1 ${isMe ? 'scale-110' : ''}`}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <div className={isMe ? 'rounded-full ring-2 ring-brand' : ''}>
        <Avatar person={person} size="md" />
      </div>
      <span className="max-w-full truncate rounded bg-paper/80 px-1 text-[11px] font-medium">
        {person.firstName}
      </span>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  )
}

const nodeTypes = { person: PersonNode }

export function GraphScreen() {
  const navigate = useNavigate()
  const { people, relationships, peopleById, meId } = useData()

  const { nodes, edges } = useMemo(() => {
    const simNodes: SimNode[] = people.map((p) => ({ id: p.id }))
    const relevant = relationships.filter(
      (r) =>
        r.type !== 'sibling' &&
        peopleById.has(r.fromId) &&
        peopleById.has(r.toId),
    )
    const simLinks: SimulationLinkDatum<SimNode>[] = relevant.map((r) => ({
      source: r.fromId,
      target: r.toId,
    }))

    const sim = forceSimulation(simNodes)
      .force('charge', forceManyBody().strength(-600))
      .force(
        'link',
        forceLink<SimNode, SimulationLinkDatum<SimNode>>(simLinks)
          .id((d) => d.id)
          .distance(120),
      )
      .force('center', forceCenter(0, 0))
      .force('collide', forceCollide(52))
      .stop()
    for (let i = 0; i < 400; i++) sim.tick()

    const posById = new Map(simNodes.map((n) => [n.id, n]))

    const rfNodes: Node[] = people.map((p) => {
      const n = posById.get(p.id)!
      return {
        id: p.id,
        type: 'person',
        position: { x: n.x ?? 0, y: n.y ?? 0 },
        data: { person: p, isMe: p.id === meId },
        draggable: true,
      }
    })

    const rfEdges: Edge[] = relevant.map((r, i) => ({
      id: `e${i}`,
      source: r.fromId,
      target: r.toId,
      type: 'straight',
      style: { stroke: EDGE_COLOR[r.type as keyof typeof EDGE_COLOR], strokeWidth: 1.5 },
    }))

    return { nodes: rfNodes, edges: rfEdges }
  }, [people, relationships, peopleById, meId])

  const onNodeClick = useCallback(
    (_: unknown, node: Node) => navigate(`/p/${node.id}`),
    [navigate],
  )

  return (
    <div className="fixed inset-0 bg-paper">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.22, maxZoom: 1.1 }}
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="!bg-paper"
      >
        <Background color="var(--color-line)" gap={24} />
      </ReactFlow>

      {/* Header overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-[calc(var(--safe-top)+0.75rem)]">
        <button
          onClick={() => navigate(-1)}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-muted shadow"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="rounded-full bg-surface/90 px-3 py-1.5 text-sm font-semibold shadow">
          Relationship graph
        </h1>
      </div>

      {/* Legend */}
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-4 pb-[calc(var(--safe-bottom)+0.75rem)] text-xs">
        {(['parent', 'partner', 'friend'] as const).map((k) => (
          <span key={k} className="flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 shadow">
            <span
              className="inline-block h-0.5 w-4 rounded"
              style={{ background: EDGE_COLOR[k] }}
            />
            {k}
          </span>
        ))}
      </div>
    </div>
  )
}
