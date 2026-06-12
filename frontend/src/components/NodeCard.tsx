import React, { useEffect, useRef, useState } from 'react'
import { Link2, X } from 'lucide-react'
import interact from 'interactjs'
import type { Node } from '../types'

interface NodeCardProps {
  node: Node
  isLinkedToTheme?: boolean
  isSelected: boolean
  isConnectingFrom: boolean
  isConnecting: boolean
  onSelect: (id: string, e: React.MouseEvent) => void
  onMove: (id: string, x: number, y: number) => void
  onDelete: (id: string) => void
  onEdit: (id: string, text: string) => void
  onStartConnect: (id: string) => void
  isPanning: () => boolean
  getScale: () => number
}

export const NodeCard: React.FC<NodeCardProps> = ({
  node, isLinkedToTheme = false, isSelected, isConnectingFrom, isConnecting,
  onSelect, onMove, onDelete, onEdit,
  onStartConnect, isPanning, getScale,
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(node.text)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Sync position from state (skip while dragging)
  useEffect(() => {
    const el = ref.current
    if (!el || el.classList.contains('dragging')) return
    el.dataset.x = String(node.x)
    el.dataset.y = String(node.y)
    el.style.transform = `translate(${node.x}px, ${node.y}px)`
  }, [node.x, node.y])

  // Drag
  useEffect(() => {
    const el = ref.current
    if (!el) return

    const interactable = interact(el).draggable({
      inertia: false,
      ignoreFrom: '.node-action, textarea',
      listeners: {
        start() {
          if (isPanning() || editing) return
          el.classList.add('dragging')
        },
        move(event) {
          if (isPanning() || editing) return
          const scale = getScale()
          const x = (parseFloat(el.dataset.x ?? '0') || 0) + event.dx / scale
          const y = (parseFloat(el.dataset.y ?? '0') || 0) + event.dy / scale
          el.style.transform = `translate(${x}px, ${y}px)`
          el.dataset.x = String(x)
          el.dataset.y = String(y)
          onMove(node.id, x, y)
        },
        end() {
          el.classList.remove('dragging')
          const x = parseFloat(el.dataset.x ?? '0') || 0
          const y = parseFloat(el.dataset.y ?? '0') || 0
          onMove(node.id, x, y)
        },
      },
    })

    return () => interactable.unset()
  }, [node.id, isPanning, onMove, editing, getScale])

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setDraft(node.text)
    setEditing(true)
    setTimeout(() => textareaRef.current?.focus(), 50)
  }

  const handleBlur = () => {
    setEditing(false)
    if (draft.trim() && draft !== node.text) {
      onEdit(node.id, draft.trim())
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      textareaRef.current?.blur()
    }
    if (e.key === 'Escape') {
      setDraft(node.text)
      setEditing(false)
    }
  }

  const borderColor = node.isOutlier
    ? '#ef4444'
    : isConnectingFrom
    ? '#34d399'
    : isSelected
    ? '#818cf8'
    : isConnecting
    ? '#34d399'
    : isLinkedToTheme
    ? '#6366f1'
    : '#2a2a35'

  const glowColor = node.isOutlier
    ? 'rgba(239,68,68,0.3)'
    : isConnectingFrom
    ? 'rgba(52,211,153,0.3)'
    : isSelected
    ? 'rgba(129,140,248,0.25)'
    : isConnecting
    ? 'rgba(52,211,153,0.15)'
    : 'transparent'

  const showActions = isSelected || isConnectingFrom

  return (
    <div
      ref={ref}
      data-node-id={node.id}
      onClick={(e) => { e.stopPropagation(); onSelect(node.id, e) }}
      onDoubleClick={handleDoubleClick}
      className="group panzoom-exclude"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        minWidth: 140,
        maxWidth: 220,
        background: node.color,
        border: `2px solid ${borderColor}`,
        boxShadow: `0 0 0 1px #2a2a35, 0 4px 16px rgba(0,0,0,0.4), 0 0 12px ${glowColor}`,
        borderRadius: 12,
        cursor: editing ? 'text' : 'grab',
        zIndex: isSelected || isConnectingFrom ? 10 : 1,
        transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
      }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-2 pt-2 pb-1">
        <div className="flex items-center gap-1">
          {node.isAiGenerated && (
            <span className="text-[9px] text-[#818cf8] font-mono uppercase tracking-wider">ai</span>
          )}
          {node.isOutlier && (
            <span className="text-[9px] text-red-400 font-mono uppercase tracking-wider">outlier</span>
          )}
          {isLinkedToTheme && !node.isOutlier && (
            <span className="text-[9px] text-[#818cf8] font-mono uppercase tracking-wider">idea</span>
          )}
        </div>
        <div className={[
          'flex items-center gap-1 transition-opacity',
          showActions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        ].join(' ')}>
          <button
            onClick={(e) => { e.stopPropagation(); onStartConnect(node.id) }}
            title="Relier à une autre idée"
            className={[
              'node-action w-5 h-5 rounded-full flex items-center justify-center transition-colors',
              isConnectingFrom
                ? 'text-[#34d399] bg-[#34d399]/15'
                : 'text-[#6b7280] hover:text-[#34d399] hover:bg-[#34d399]/10',
            ].join(' ')}
          >
            <Link2 size={10} strokeWidth={2.5} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(node.id) }}
            title="Supprimer"
            className="node-action w-5 h-5 rounded-full flex items-center justify-center text-[#6b7280] hover:text-red-400 hover:bg-red-400/10 transition-colors"
          >
            <X size={10} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Text content */}
      <div className="px-3 pb-3">
        {editing ? (
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm text-[#e8e8f0] resize-none focus:outline-none leading-relaxed"
            style={{ minHeight: 40 }}
            rows={3}
          />
        ) : (
          <p className="text-sm text-[#e8e8f0] leading-relaxed break-words select-none">
            {node.text}
          </p>
        )}
      </div>
    </div>
  )
}
