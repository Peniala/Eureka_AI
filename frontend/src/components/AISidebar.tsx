import React, { useState } from 'react'
import {
  Sparkles, Plus, Share2, Link, Tag, AlertTriangle, FileText, CornerDownLeft, X,
  type LucideIcon,
} from 'lucide-react'
import type { ActionType } from '../types'

const iconClass = 'w-3.5 h-3.5 shrink-0 text-[#9999aa]'

interface AISidebarProps {
  onAction: (action: ActionType, question?: string) => void
  isLoading: boolean
  hasNodes: boolean
  hasSelection: boolean
  hasGroups: boolean
  aiMessage: string | null
  onClearMessage: () => void
}

const ACTIONS: {
  id: ActionType
  label: string
  Icon: LucideIcon
  desc: string
  descAlt?: string // alternative description when selection state differs
  needsNodes: boolean
  needsSelection: boolean
  needsGroups?: boolean
}[] = [
    {
      id: 'amplify',
      label: 'Amplify',
      Icon: Sparkles,
      desc: 'Select a node first - adds three depth ideas',
      needsNodes: true,
      needsSelection: true,
    },
    {
      id: 'suggest',
      label: 'Suggest',
      Icon: Plus,
      desc: 'Broaden - add another idea',
      descAlt: 'Deepen - add sub idea',
      needsNodes: true,
      needsSelection: false,
    },
    {
      id: 'connect',
      label: 'Connect',
      Icon: Share2,
      desc: 'Suggest missing connections between ideas',
      needsNodes: true,
      needsSelection: false,
    },
    {
      id: 'cluster',
      label: 'Cluster',
      Icon: Link,
      desc: 'Group similar ideas together',
      needsNodes: true,
      needsSelection: false,
    },
    {
      id: 'label',
      label: 'Label Groups',
      Icon: Tag,
      desc: 'Name each cluster contextually',
      needsNodes: true,
      needsSelection: false,
      needsGroups: true,
    },
    {
      id: 'clean',
      label: 'Clean',
      Icon: AlertTriangle,
      desc: 'Mark ideas that are out of context',
      needsNodes: true,
      needsSelection: false,
    },
    {
      id: 'synthesize',
      label: 'Synthesize',
      Icon: FileText,
      desc: 'Generate a structured report from the canvas',
      needsNodes: true,
      needsSelection: false,
    },
  ]

export const AISidebar: React.FC<AISidebarProps> = ({
  onAction, isLoading, hasNodes, hasSelection, hasGroups, aiMessage, onClearMessage,
}) => {
  const [question, setQuestion] = useState('')

  const handleAsk = () => {
    const q = question.trim()
    if (!q) return
    onAction('ask', q)
    setQuestion('')
  }

  return (
    <aside className="flex flex-col w-80 h-full min-h-0 border-l border-[#2a2a35] bg-[#0d0d0f] shrink-0 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#2a2a35] shrink-0">
        <p className="text-xs font-semibold text-[#aa9999] uppercase tracking-widest">Actions</p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-1 p-3 flex-1 min-h-0 overflow-y-auto">
        {ACTIONS.map(action => {
          const disabled =
            isLoading ||
            (action.needsNodes && !hasNodes) ||
            (action.needsSelection && !hasSelection) ||
            (action.needsGroups && !hasGroups)

          // Show alternative description when applicable (e.g. Suggest with selection)
          const displayDesc = (action.descAlt && hasSelection)
            ? action.descAlt
            : action.desc

          return (
            <button
              key={action.id}
              onClick={() => !disabled && onAction(action.id)}
              disabled={disabled}
              title={displayDesc}
              className={[
                'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all duration-150',
                disabled
                  ? 'opacity-30 cursor-not-allowed'
                  : 'hover:bg-[#1e1e24] cursor-pointer',
              ].join(' ')}
            >
              <action.Icon className={iconClass} strokeWidth={2} />
              <div>
                <p className="text-xs font-medium text-[#e8e8f0]">{action.label}</p>
                <p className="text-[10px] text-[#6b7280] leading-tight mt-0.5">
                  {displayDesc}
                </p>
              </div>
              {isLoading && action.id === 'amplify' && (
                <span className="ml-auto w-3 h-3 border border-[#818cf8] border-t-transparent rounded-full animate-spin" />
              )}
            </button>
          )
        })}
      </div>

      {/* Chat + ask — fixed footer, scrollable message */}
      <div className="shrink-0 border-t border-[#2a2a35]">
        {aiMessage && (
          <div className="mx-3 mt-3 p-3 bg-[#1e1e24] border border-[#2a2a35] rounded-xl relative max-h-28 overflow-y-auto">
            <button
              onClick={onClearMessage}
              className="absolute top-2 right-2 text-[#6b7280] hover:text-[#e8e8f0] z-10"
            >
              <X size={10} strokeWidth={2.5} />
            </button>
            <p className="text-[11px] text-[#9999aa] leading-relaxed pr-4 break-words">{aiMessage}</p>
          </div>
        )}

        {isLoading && (
          <div className="mx-3 mt-3 flex items-center gap-2 px-3 py-2 bg-[#1e1e24] rounded-xl">
            <span className="w-3 h-3 border border-[#818cf8] border-t-transparent rounded-full animate-spin" />
            <span className="text-[11px] text-[#818cf8]">AI thinking…</span>
          </div>
        )}

        <div className="p-3">
          <div className="flex gap-1.5">
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAsk()}
              placeholder="Ask about canvas…"
              className="flex-1 bg-[#16161a] border border-[#2a2a35] rounded-lg px-2.5 py-1.5 text-xs text-[#e8e8f0] placeholder-[#6b7280] focus:outline-none focus:border-[#3a3a48]"
            />
            <button
              onClick={handleAsk}
              disabled={!question.trim() || isLoading}
              className="px-2.5 py-1.5 bg-[#1e1e24] border border-[#2a2a35] rounded-lg text-xs text-[#9999aa] hover:text-[#e8e8f0] hover:bg-[#2a2a35] disabled:opacity-40 transition-all"
            >
              <CornerDownLeft className="w-3 h-3" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
