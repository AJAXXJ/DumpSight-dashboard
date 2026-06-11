import dagre from 'dagre'
import type { Node, Edge } from '@vue-flow/core'
import { MarkerType } from '@vue-flow/core'
import type { CrashApi } from '#/api'


const NODE_WIDTH = 180
const NODE_HEIGHT = 56

export function useGraphLayout(spec: CrashApi.GraphSpec): {
  nodes: Node[]
  edges: Edge[]
} {
  const g = new dagre.graphlib.Graph()
  g.setGraph({
    rankdir: 'TB',
    ranksep: 80,
    nodesep: 40,
  })
  g.setDefaultEdgeLabel(() => ({}))

  for (const node of spec.nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  }

  for (const edge of spec.edges) {
    g.setEdge(edge.source, edge.target)
  }

  dagre.layout(g)

  // ── 预计算 crash 节点 ID 集合 ──────────────────────────
  const crashNodeIds = new Set(
    spec.nodes.filter((n) => n.is_crash).map((n) => n.id),
  )

  // ── 追溯崩溃路径（从 crash 节点反向走到根） ────────────
  const crashPathNodeIds = new Set<string>()
  const crashPathEdgeIds = new Set<string>()

  if (crashNodeIds.size > 0) {
    // 构建反向邻接表：child -> [parentIds]
    const parents = new Map<string, string[]>()
    for (const e of spec.edges) {
      if (!parents.has(e.target)) parents.set(e.target, [])
      parents.get(e.target)!.push(e.source)
    }

    // BFS 从 crash 节点向上追溯
    const queue = [...crashNodeIds]
    for (const id of queue) {
      crashPathNodeIds.add(id)
    }
    while (queue.length > 0) {
      const current = queue.shift()!
      for (const parent of parents.get(current) ?? []) {
        if (!crashPathNodeIds.has(parent)) {
          crashPathNodeIds.add(parent)
          queue.push(parent)
        }
      }
    }

    // 标记崩溃路径上的边
    for (const e of spec.edges) {
      if (crashPathNodeIds.has(e.source) && crashPathNodeIds.has(e.target)) {
        crashPathEdgeIds.add(`${e.source}->${e.target}`)
      }
    }
  }

  const hasCrash = crashNodeIds.size > 0

  // ── 生成节点 ───────────────────────────────────────────
  const nodes: Node[] = spec.nodes.map((n) => {
    const pos = g.node(n.id)
    const isOnCrashPath = crashPathNodeIds.has(n.id)

    return {
      id: n.id,
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      },
      type: n.is_crash ? 'crashNode' : 'normalNode',
      data: {
        label: n.label,
        address: n.address,
        depth: n.depth,
        threadId: n.thread_id,
        type: n.type,
        isCrash: n.is_crash,
        isOnCrashPath,
      },
      style: {
        width: `${NODE_WIDTH}px`,
        height: `${NODE_HEIGHT}px`,
        ...(!isOnCrashPath && hasCrash ? { opacity: 0.35 } : {}),
      },
    }
  })

  // ── 生成边 ──────────────────────────────────────────���──
  const edges: Edge[] = spec.edges.map((e, i) => {
    const edgeKey = `${e.source}->${e.target}`
    const isOnCrashPath = crashPathEdgeIds.has(edgeKey)

    return {
      id: `e-${i}`,
      source: e.source,
      target: e.target,
      type: 'smoothstep',
      animated: isOnCrashPath,
      style: {
        stroke: isOnCrashPath ? '#E24B4A' : '#94a3b8',
        strokeWidth: isOnCrashPath ? 2.5 : 1,
        opacity: isOnCrashPath ? 1 : hasCrash ? 0.18 : 0.6,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isOnCrashPath ? '#E24B4A' : '#94a3b8',
      },
      data: { threadId: e.thread_id, isOnCrashPath },
    }
  })

  return { nodes, edges }
}
