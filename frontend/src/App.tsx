import React, { useState, useCallback, useEffect, useRef } from 'react'
import html2canvas from 'html2canvas'
import { Canvas } from './components/Canvas'
import { AISidebar } from './components/AISidebar'
import { useCanvasState } from './hooks/useCanvasState'
import { executeAction } from './services/api'
import type { ActionType } from './types'
import { Feather as FeatherIcon, Search, X, Download, Image as ImageIcon } from 'lucide-react'

export default function App() {
  const {
    nodes, edges, groups, theme, themeNodeIds, aiMessage, synthesisReport,
    getCanvas, setTheme, addNode, updateNode, deleteNode, moveNode,
    addEdge, deleteEdge, applyActions, clearCanvas, clearAiMessage, clearSynthesisReport,
  } = useCanvasState()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canvasInnerRef = useRef<HTMLDivElement | null>(null)

  const handleSelectNode = useCallback((id: string | null) => {
    setSelectedId(id)
  }, [])

  const handleDeleteNode = useCallback((id: string) => {
    deleteNode(id)
    setSelectedId(prev => prev === id ? null : prev)
  }, [deleteNode])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedId) return
      if (['TEXTAREA', 'INPUT'].includes((e.target as HTMLElement).tagName)) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        handleDeleteNode(selectedId)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId, handleDeleteNode])

  const handleAction = useCallback(async (action: ActionType, question?: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const canvas = getCanvas()
      const result = await executeAction({
        action,
        canvas,
        theme: theme.trim() || undefined,
        // Pass selectedId for both amplify and suggest (context-aware suggest)
        target_node_id: (action === 'amplify' || action === 'suggest')
          ? (selectedId ?? undefined)
          : undefined,
        question,
      })
      applyActions(result.actions, result.message, result.theme)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI request failed')
    } finally {
      setIsLoading(false)
    }
  }, [getCanvas, theme, selectedId, applyActions])

  const handleThemeChange = useCallback((value: string) => {
    setTheme(value)
  }, [setTheme])

  const handleThemeKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur()
    }
  }, [])

  const handleAddNode = useCallback((x: number, y: number) => {
    addNode(x, y, 'New idea')
  }, [addNode])

  const handleEditNode = useCallback((id: string, text: string) => {
    updateNode(id, { text })
  }, [updateNode])

  // Export as Image
  const handleExportImage = async () => {
    const inner = canvasInnerRef.current
    if (!inner || nodes.length === 0) return

    // Compute bounding box of all nodes with padding
    const padding = 80
    const xs = nodes.map(n => n.x)
    const ys = nodes.map(n => n.y)
    const minX = Math.min(...xs) - padding
    const minY = Math.min(...ys) - padding
    const maxX = Math.max(...xs) + 240 + padding  // card width ~220 + padding
    const maxY = Math.max(...ys) + 120 + padding  // card height ~100 + padding
    const width = maxX - minX
    const height = maxY - minY

    try {
      const canvas = await html2canvas(inner, {
        x: minX,
        y: minY,
        width,
        height,
        backgroundColor: '#0d0d0f',
        scale: 2,
        useCORS: true,
        logging: false,
      })
      const link = document.createElement('a')
      link.download = `EurekaAI-${Date.now()}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (err) {
      console.error('Export failed:', err)
      setError('Image export failed')
    }
  }

  // Render markdown-like text for synthesis report
  const renderReport = (text: string) => {
    // Simple markdown rendering: headings, bold, lists, paragraphs
    const lines = text.split('\n')
    const elements: React.ReactNode[] = []
    let key = 0

    for (const line of lines) {
      const trimmed = line.trim()

      if (trimmed.startsWith('## ')) {
        elements.push(
          <h2 key={key++} className="text-lg font-bold text-[#e8e8f0] mt-5 mb-2">
            {trimmed.slice(3)}
          </h2>
        )
      } else if (trimmed.startsWith('# ')) {
        elements.push(
          <h1 key={key++} className="text-xl font-bold text-[#e8e8f0] mt-4 mb-3 pb-2 border-b border-[#2a2a35]">
            {trimmed.slice(2)}
          </h1>
        )
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const content = trimmed.slice(2)
        // Handle bold within list items
        const parts = content.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="text-[#c4b5fd] font-semibold">{part.slice(2, -2)}</strong>
          }
          return part
        })
        elements.push(
          <li key={key++} className="text-sm text-[#b0b0c0] leading-relaxed ml-4 mb-1 list-disc">
            {parts}
          </li>
        )
      } else if (trimmed === '') {
        elements.push(<div key={key++} className="h-2" />)
      } else {
        // Paragraph : handle bold inline
        const parts = trimmed.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="text-[#c4b5fd] font-semibold">{part.slice(2, -2)}</strong>
          }
          return part
        })
        elements.push(
          <p key={key++} className="text-sm text-[#b0b0c0] leading-relaxed mb-3">
            {parts}
          </p>
        )
      }
    }
    return elements
  }

  return (
    <div className="flex flex-col w-full h-full overflow-hidden">
      {/* Top bar */}
      <header className="relative z-20 flex items-center justify-between px-5 py-3 border-b border-[#2a2a35] bg-[#0d0d0f]/90 backdrop-blur-sm shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg">
            <FeatherIcon className="w-4 h-4 text-[#fb2424]" strokeWidth={2} />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#e8e8f0] leading-none">EurekaAI</p>
            <p className="text-[10px] text-[#6b7280] leading-none mt-0.5">From Brainstorming to Breakthrough.</p>
          </div>
        </div>

        {/* Theme */}
        <div className="flex items-center gap-2 flex-1 max-w-xl mx-6 min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#6b7280] shrink-0">
            Thème
          </span>
          <input
            value={theme}
            onChange={e => handleThemeChange(e.target.value)}
            onKeyDown={handleThemeKeyDown}
            placeholder="Entrez votre thème…"
            className="flex-1 min-w-0 bg-[#16161a] border border-[#2a2a35] rounded-lg px-3 py-1.5 text-sm text-[#e8e8f0] placeholder-[#6b7280] focus:outline-none focus:border-[#818cf8]/50"
          />
          <button
            onClick={() => handleAction('find_theme')}
            disabled={isLoading || nodes.length === 0}
            title="Identifier le thème central avec l'IA"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#312e81]/50 bg-[#312e81]/15 text-xs font-medium text-[#c4b5fd] hover:bg-[#312e81]/25 transition-all disabled:opacity-40 shrink-0"
          >
            <Search className="w-3.5 h-3.5" strokeWidth={2} />
            Find Theme
          </button>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 text-xs text-[#6b7280] shrink-0">
          <span>{nodes.length} idées</span>
          <span>·</span>
          <span>{edges.length} liens</span>
          {selectedId && (
            <>
              <span>·</span>
              <span className="text-[#818cf8]">1 sélectionnée</span>
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {error && (
            <span className="text-xs text-red-400 max-w-xs truncate">{error}</span>
          )}
          <button
            onClick={handleExportImage}
            disabled={nodes.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2a2a35] text-xs text-[#9999aa] hover:text-[#e8e8f0] hover:bg-[#1e1e24] transition-all disabled:opacity-40"
          >
            <ImageIcon className="w-3 h-3" strokeWidth={2.5} />
            Export
          </button>
          <button
            onClick={clearCanvas}
            disabled={nodes.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#2a2a35] text-xs text-[#9999aa] hover:text-red-400 hover:border-red-900/40 hover:bg-red-950/20 transition-all disabled:opacity-40"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
            </svg>
            Clear
          </button>
        </div>
      </header>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas */}
        <main className="flex-1 overflow-hidden relative">
          <Canvas
            theme={theme}
            themeNodeIds={themeNodeIds}
            nodes={nodes}
            edges={edges}
            groups={groups}
            selectedId={selectedId}
            onSelectNode={handleSelectNode}
            onMoveNode={moveNode}
            onDeleteNode={handleDeleteNode}
            onEditNode={handleEditNode}
            onAddNode={handleAddNode}
            onAddEdge={addEdge}
            onDeleteEdge={deleteEdge}
            canvasInnerRef={canvasInnerRef}
          />
        </main>

        {/* AI Sidebar */}
        <AISidebar
          onAction={handleAction}
          isLoading={isLoading}
          hasNodes={nodes.length > 0}
          hasSelection={selectedId !== null}
          hasGroups={groups.length > 0}
          aiMessage={aiMessage}
          onClearMessage={clearAiMessage}
        />
      </div>

      {/* Synthesis Report Modal */}
      {synthesisReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={clearSynthesisReport}
        >
          <div
            className="relative w-full max-w-2xl max-h-[80vh] mx-4 bg-[#12121a] border border-[#2a2a35] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2a35] shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#818cf8]">Synthesis Report</span>
                {theme.trim() && (
                  <span className="text-xs text-[#6b7280]">— {theme}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const blob = new Blob([synthesisReport], { type: 'text/markdown' })
                    const a = document.createElement('a')
                    a.href = URL.createObjectURL(blob)
                    a.download = `EurekaAI-Synthesis-${Date.now()}.md`
                    a.click()
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#312e81]/50 bg-[#312e81]/15 text-[10px] font-medium text-[#c4b5fd] hover:bg-[#312e81]/25 transition-all"
                >
                  <Download className="w-3 h-3" />
                  Download
                </button>
                <button
                  onClick={clearSynthesisReport}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[#6b7280] hover:text-[#e8e8f0] hover:bg-[#1e1e24] transition-all"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Modal body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {renderReport(synthesisReport)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
