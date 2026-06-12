import React from 'react'
import type { Edge, Node } from '../types'

interface EdgeLayerProps {
  edges: Edge[]
  nodes: Node[]
  onDeleteEdge: (id: string) => void
  pendingFrom: string | null
  mousePos: { x: number; y: number } | null
}

const getNodeCenter = (node: Node) => ({
  x: node.x + 85, // half of card width
  y: node.y + 45, // approx center height
})

export const EdgeLayer: React.FC<EdgeLayerProps> = ({
  edges, nodes, onDeleteEdge, pendingFrom, mousePos
}) => {
  const nodeMap = new Map(nodes.map(n => [n.id, n]))

  return (
    <svg
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        overflow: 'visible',
        zIndex: 0,
      }}
    >
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#3a3a4a" />
        </marker>
      </defs>

      {/* Existing edges */}
      {edges.map(edge => {
        const from = nodeMap.get(edge.from)
        const to = nodeMap.get(edge.to)
        if (!from || !to) return null

        const fc = getNodeCenter(from)
        const tc = getNodeCenter(to)
        const mx = (fc.x + tc.x) / 2
        const my = (fc.y + tc.y) / 2

        return (
          <g key={edge.id}>
            {/* Invisible thick line for easier clicking */}
            <line
              x1={fc.x} y1={fc.y}
              x2={tc.x} y2={tc.y}
              stroke="transparent"
              strokeWidth={16}
              style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
              onClick={() => onDeleteEdge(edge.id)}
            />
            <line
              x1={fc.x} y1={fc.y}
              x2={tc.x} y2={tc.y}
              stroke="#3a3a4a"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            {/* Delete dot on hover */}
            <circle
              cx={mx} cy={my} r={6}
              fill="#1a1a24"
              stroke="#3a3a4a"
              strokeWidth={1}
              style={{ pointerEvents: 'all', cursor: 'pointer' }}
              onClick={() => onDeleteEdge(edge.id)}
            />
          </g>
        )
      })}

      {/* Pending connection line */}
      {pendingFrom && mousePos && (() => {
        const from = nodeMap.get(pendingFrom)
        if (!from) return null
        const fc = getNodeCenter(from)
        return (
          <line
            x1={fc.x} y1={fc.y}
            x2={mousePos.x} y2={mousePos.y}
            stroke="#34d399"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            opacity={0.7}
          />
        )
      })()}
    </svg>
  )
}
