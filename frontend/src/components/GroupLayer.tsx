import React from 'react'
import type { Group, Node } from '../types'

interface GroupLayerProps {
  groups: Group[]
  nodes: Node[]
}

const PADDING = 40

export const GroupLayer: React.FC<GroupLayerProps> = ({ groups, nodes }) => {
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
      {groups.map(group => {
        const groupNodes = group.nodeIds
          .map(id => nodeMap.get(id))
          .filter(Boolean) as Node[]

        if (groupNodes.length === 0) return null

        const xs = groupNodes.map(n => n.x)
        const ys = groupNodes.map(n => n.y)
        const minX = Math.min(...xs) - PADDING
        const minY = Math.min(...ys) - PADDING
        const maxX = Math.max(...xs) + 220 + PADDING  // card width
        const maxY = Math.max(...ys) + 100 + PADDING  // card height

        const color = group.color

        return (
          <g key={group.id}>
            <rect
              x={minX} y={minY}
              width={maxX - minX}
              height={maxY - minY}
              rx={16} ry={16}
              fill={`${color}18`}
              stroke={`${color}55`}
              strokeWidth={1.5}
              strokeDasharray="8 4"
            />
            <text
              x={minX + 12}
              y={minY + 18}
              fontSize={11}
              fontFamily="Inter, sans-serif"
              fontWeight="600"
              fill={color}
              opacity={0.8}
              letterSpacing="0.05em"
            >
              {group.label.toUpperCase()}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
