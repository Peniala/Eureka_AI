import React, { useRef, useEffect, useCallback, useState, type RefObject } from 'react'
import Panzoom, { PanzoomObject } from '@panzoom/panzoom'
import { NodeCard } from './NodeCard'
import { EdgeLayer } from './EdgeLayer'
import { GroupLayer } from './GroupLayer'
import type { Node, Edge, Group } from '../types'

interface CanvasProps {
  theme: string
  themeNodeIds: string[]
  nodes: Node[]
  edges: Edge[]
  groups: Group[]
  selectedId: string | null
  onSelectNode: (id: string | null, e?: React.MouseEvent) => void
  onMoveNode: (id: string, x: number, y: number) => void
  onDeleteNode: (id: string) => void
  onEditNode: (id: string, text: string) => void
  onAddNode: (x: number, y: number) => void
  onAddEdge: (from: string, to: string) => void
  onDeleteEdge: (id: string) => void
  canvasInnerRef?: RefObject<HTMLDivElement | null>
}

export const Canvas: React.FC<CanvasProps> = ({
  theme, themeNodeIds,
  nodes, edges, groups, selectedId,
  onSelectNode, onMoveNode, onDeleteNode, onEditNode,
  onAddNode, onAddEdge, onDeleteEdge, canvasInnerRef,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const panzoomRef = useRef<PanzoomObject | null>(null)
  const isPanningRef = useRef(false)
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null)
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null)
  const isPanning = useCallback(() => isPanningRef.current, [])

  const getScale = useCallback(() => panzoomRef.current?.getScale() ?? 1, [])

  // Init panzoom
  useEffect(() => {
    if (!wrapperRef.current || !innerRef.current) return

    const pz = Panzoom(innerRef.current, {
      maxScale: 2,
      minScale: 0.25,
      contain: 'outside',
      canvas: true,
      cursor: 'default',
      disablePan: true,
      excludeClass: 'panzoom-exclude',
    })
    panzoomRef.current = pz

    const wrapper = wrapperRef.current
    let isSpaceDown = false
    let isDragging = false
    let lastX = 0, lastY = 0

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); pz.zoomWithWheel(e) }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !['TEXTAREA', 'INPUT'].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault(); isSpaceDown = true; wrapper.style.cursor = 'grab'
      }
      if (e.code === 'Escape') {
        setConnectingFrom(null)
        setMousePos(null)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpaceDown = false; isDragging = false
        isPanningRef.current = false; wrapper.style.cursor = ''
      }
    }
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 1 || isSpaceDown) {
        e.preventDefault(); isDragging = true
        isPanningRef.current = true; lastX = e.clientX; lastY = e.clientY
        wrapper.style.cursor = 'grabbing'
      }
    }
    const onMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX; const dy = e.clientY - lastY
        lastX = e.clientX; lastY = e.clientY
        const { x, y } = pz.getPan(); pz.pan(x + dx, y + dy, { force: true })
      }
    }
    const onMouseUp = () => {
      isDragging = false; isPanningRef.current = false
      wrapper.style.cursor = isSpaceDown ? 'grab' : ''
    }

    wrapper.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    wrapper.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)

    return () => {
      pz.destroy()
      wrapper.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      wrapper.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  // Double-click on canvas to add node
  const handleDoubleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-id]')) return
    const inner = innerRef.current
    if (!inner) return
    const scale = panzoomRef.current?.getScale() ?? 1
    const pan = panzoomRef.current?.getPan() ?? { x: 0, y: 0 }
    const rect = inner.getBoundingClientRect()
    const x = (e.clientX - rect.left) / scale
    const y = (e.clientY - rect.top) / scale
    onAddNode(x, y)
  }, [onAddNode])

  // Click on canvas background deselects
  const handleClick = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-node-id]')) return
    onSelectNode(null)
    if (connectingFrom) setConnectingFrom(null)
  }, [onSelectNode, connectingFrom])

  // Track mouse position for pending edge line
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!connectingFrom) return
    const inner = innerRef.current
    if (!inner) return
    const scale = panzoomRef.current?.getScale() ?? 1
    const rect = inner.getBoundingClientRect()
    setMousePos({
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
    })
  }, [connectingFrom])

  const handleStartConnect = useCallback((id: string) => {
    if (connectingFrom && connectingFrom !== id) {
      onAddEdge(connectingFrom, id)
      setConnectingFrom(null)
      setMousePos(null)
      return
    }
    setConnectingFrom(connectingFrom === id ? null : id)
    setMousePos(null)
  }, [connectingFrom, onAddEdge])

  const handleNodeSelect = useCallback((id: string) => {
    if (connectingFrom) {
      if (connectingFrom !== id) {
        onAddEdge(connectingFrom, id)
      }
      setConnectingFrom(null)
      setMousePos(null)
      return
    }
    onSelectNode(id)
  }, [connectingFrom, onAddEdge, onSelectNode])

  const themeLinked = new Set(themeNodeIds)

  return (
    <div className="flex flex-col w-full h-full overflow-hidden">
      {theme.trim() && (
        <div className="shrink-0 flex items-center gap-2 px-4 py-2 border-b border-[#312e81]/40 bg-[#312e81]/10">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#818cf8] shrink-0">
            Thème
          </span>
          <p className="text-sm font-medium text-[#c4b5fd] truncate">{theme}</p>
          <span className="ml-auto text-[10px] text-[#6b7280] shrink-0">
            {themeNodeIds.length} idée{themeNodeIds.length !== 1 ? 's' : ''} liée{themeNodeIds.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      <div
        ref={wrapperRef}
        style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}
        className="canvas-bg select-none flex-1"
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onMouseMove={handleMouseMove}
      >
      <div ref={(el) => {
        (innerRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
        if (canvasInnerRef) (canvasInnerRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
      }} style={{ width: 4000, height: 4000, position: 'relative' }}>
        {/* Groups background */}
        <GroupLayer groups={groups} nodes={nodes} />

        {/* Edges */}
        <EdgeLayer
          edges={edges}
          nodes={nodes}
          onDeleteEdge={onDeleteEdge}
          pendingFrom={connectingFrom}
          mousePos={mousePos}
        />

        {/* Nodes */}
        {nodes.map(node => (
          <NodeCard
            key={node.id}
            node={node}
            isLinkedToTheme={themeLinked.has(node.id)}
            isSelected={selectedId === node.id}
            isConnectingFrom={connectingFrom === node.id}
            isConnecting={connectingFrom !== null && connectingFrom !== node.id}
            onSelect={(id, e) => { e.stopPropagation(); handleNodeSelect(id) }}
            onMove={onMoveNode}
            onDelete={onDeleteNode}
            onEdit={onEditNode}
            onStartConnect={handleStartConnect}
            isPanning={isPanning}
            getScale={getScale}
          />
        ))}

        {/* Connection mode hint */}
        {connectingFrom && (
          <div
            className="pointer-events-none absolute z-20 px-3 py-1.5 rounded-lg bg-[#34d399]/10 border border-[#34d399]/30 text-[11px] text-[#34d399]"
            style={{ left: 16, top: 16 }}
          >
            Cliquez sur une autre idée pour la relier · Échap pour annuler
          </div>
        )}

        {/* Empty state hint */}
        {nodes.length === 0 && (
          <div
            className="pointer-events-none absolute flex flex-col items-center gap-2"
            style={{ left: '50vw', top: '40vh', transform: 'translate(-50%, -50%)' }}
          >
            <p className="text-[#3a3a48] text-sm font-medium">Double-click anywhere to add an idea</p>
            <p className="text-[#2a2a35] text-xs">Glisser pour déplacer · Lier via l'icône · Suppr pour effacer</p>
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
