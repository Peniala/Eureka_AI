import { useState, useCallback, useEffect, useRef } from 'react'
import type { Node, Edge, Group, CanvasState, AIAction } from '../types'

const STORAGE_KEY = 'eureka_canvas_v1'

interface PersistedCanvas {
  nodes: Node[]
  edges: Edge[]
  groups: Group[]
  theme: string
  themeNodeIds: string[]
}

let idCounter = 0
const uid = (prefix: string) => `${prefix}_${Date.now()}_${idCounter++}`

const bumpIdCounter = (nodes: Node[], edges: Edge[], groups: Group[]) => {
  for (const id of [...nodes.map(n => n.id), ...edges.map(e => e.id), ...groups.map(g => g.id)]) {
    const match = id.match(/_(\d+)$/)
    if (match) idCounter = Math.max(idCounter, Number(match[1]) + 1)
  }
}

const loadPersisted = (): PersistedCanvas | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<PersistedCanvas>
    if (!Array.isArray(data.nodes)) return null
    const state: PersistedCanvas = {
      nodes: data.nodes,
      edges: Array.isArray(data.edges) ? data.edges : [],
      groups: Array.isArray(data.groups) ? data.groups : [],
      theme: typeof data.theme === 'string' ? data.theme : '',
      themeNodeIds: Array.isArray(data.themeNodeIds) ? data.themeNodeIds : [],
    }
    bumpIdCounter(state.nodes, state.edges, state.groups)
    return state
  } catch {
    return null
  }
}

const savePersisted = (state: PersistedCanvas) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // ignore quota errors
  }
}

const GROUP_COLORS: Record<string, string> = {
  '3B82F6': '#3B82F6',
  '10B981': '#10B981',
  'F59E0B': '#F59E0B',
  'EF4444': '#EF4444',
  '8B5CF6': '#8B5CF6',
  'EC4899': '#EC4899',
}

const resolveColor = (hex: string) => {
  const clean = hex.replace('#', '')
  return GROUP_COLORS[clean] ?? `#${clean}`
}

const initial = loadPersisted()

export const useCanvasState = () => {
  const [nodes, setNodes] = useState<Node[]>(initial?.nodes ?? [])
  const [edges, setEdges] = useState<Edge[]>(initial?.edges ?? [])
  const [groups, setGroups] = useState<Group[]>(initial?.groups ?? [])
  const [theme, setThemeState] = useState<string>(initial?.theme ?? '')
  const [themeNodeIds, setThemeNodeIds] = useState<string[]>(initial?.themeNodeIds ?? [])
  const [aiMessage, setAiMessage] = useState<string | null>(null)
  const [synthesisReport, setSynthesisReport] = useState<string | null>(null)
  const skipNextSave = useRef(false)

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false
      return
    }
    const timer = setTimeout(() => {
      savePersisted({ nodes, edges, groups, theme, themeNodeIds })
    }, 400)
    return () => clearTimeout(timer)
  }, [nodes, edges, groups, theme, themeNodeIds])

  const getCanvas = useCallback((): CanvasState => ({
    nodes,
    edges: edges.map(e => ({ id: e.id, from: e.from, to: e.to })),
    groups,
  }), [nodes, edges, groups])

  const linkAllNodesToTheme = useCallback((nodeList?: Node[]) => {
    const ids = (nodeList ?? nodes).map(n => n.id)
    setThemeNodeIds(ids)
  }, [nodes])

  const setTheme = useCallback((text: string) => {
    setThemeState(text)
    if (text.trim()) {
      setThemeNodeIds(nodes.map(n => n.id))
    } else {
      setThemeNodeIds([])
    }
  }, [nodes])

  // --- Node operations ---
  const addNode = useCallback((x: number, y: number, text = 'New idea'): Node => {
    const node: Node = {
      id: uid('n'),
      text,
      x,
      y,
      color: '#1a1a24',
      group: null,
      isAiGenerated: false,
      isOutlier: false,
    }
    setNodes(prev => [...prev, node])
    setThemeNodeIds(prev => theme.trim() ? [...prev, node.id] : prev)
    return node
  }, [theme])

  const updateNode = useCallback((id: string, changes: Partial<Node>) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, ...changes } : n))
  }, [])

  const deleteNode = useCallback((id: string) => {
    setNodes(prev => prev.filter(n => n.id !== id))
    setEdges(prev => prev.filter(e => e.from !== id && e.to !== id))
    setGroups(prev => prev.map(g => ({ ...g, nodeIds: g.nodeIds.filter(nid => nid !== id) })))
    setThemeNodeIds(prev => prev.filter(nid => nid !== id))
  }, [])

  const moveNode = useCallback((id: string, x: number, y: number) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, x, y } : n))
  }, [])

  // --- Edge operations ---
  const addEdge = useCallback((from: string, to: string): Edge | null => {
    if (from === to) return null
    let created: Edge | null = null
    setEdges(prev => {
      const exists = prev.some(e =>
        (e.from === from && e.to === to) || (e.from === to && e.to === from)
      )
      if (exists) return prev
      const edge: Edge = { id: uid('e'), from, to }
      created = edge
      return [...prev, edge]
    })
    return created
  }, [])

  const deleteEdge = useCallback((id: string) => {
    setEdges(prev => prev.filter(e => e.id !== id))
  }, [])

  // --- Apply AI actions ---
  const applyActions = useCallback((actions: AIAction[], message?: string, themeText?: string) => {
    if (message) setAiMessage(message)
    const activeTheme = themeText?.trim() || theme.trim()
    if (themeText?.trim()) {
      setThemeState(themeText.trim())
    }

    setNodes(prevNodes => {
      let updatedNodes = [...prevNodes]

      for (const action of actions) {
        const d = action.data

        if (action.type === 'create_node') {
          const newNode: Node = {
            id: (d.id as string) || uid('n'),
            text: d.text as string,
            x: d.x as number,
            y: d.y as number,
            color: (d.color as string) || '#1a1a24',
            group: null,
            isAiGenerated: true,
            isOutlier: false,
          }
          updatedNodes = [...updatedNodes, newNode]
        }

        if (action.type === 'create_synthesis') {
          // Store the report in state for modal display
          const report = d.report as string | undefined
          if (report) {
            setSynthesisReport(report)
          } else {
            // Fallback: use text field if report not present
            setSynthesisReport(d.text as string ?? 'No report generated.')
          }
        }

        if (action.type === 'mark_outlier') {
          updatedNodes = updatedNodes.map(n =>
            n.id === (d.nodeId as string) ? { ...n, isOutlier: true } : n
          )
        }
      }

      if (activeTheme) {
        setThemeNodeIds(updatedNodes.map(n => n.id))
      }

      return updatedNodes
    })

    setEdges(prevEdges => {
      let updatedEdges = [...prevEdges]
      for (const action of actions) {
        const d = action.data
        if (action.type === 'add_edge') {
          const from = d.from as string
          const to = d.to as string
          if (from && to && from !== to) {
            const exists = updatedEdges.some(e =>
              (e.from === from && e.to === to) || (e.from === to && e.to === from)
            )
            if (!exists) {
              updatedEdges = [...updatedEdges, { id: uid('e'), from, to }]
            }
          }
        }
      }
      return updatedEdges
    })

    setGroups(prevGroups => {
      let updatedGroups = [...prevGroups]
      for (const action of actions) {
        const d = action.data
        if (action.type === 'create_group') {
          const newGroup: Group = {
            id: (d.id as string) || uid('grp'),
            label: d.label as string,
            color: resolveColor(d.color as string),
            nodeIds: d.nodeIds as string[],
          }
          updatedGroups = [...updatedGroups, newGroup]
          setNodes(prev => prev.map(n =>
            newGroup.nodeIds.includes(n.id) ? { ...n, group: newGroup.id } : n
          ))
        }
        if (action.type === 'update_group_label') {
          updatedGroups = updatedGroups.map(g =>
            g.id === (d.id as string) ? { ...g, label: d.label as string } : g
          )
        }
      }
      return updatedGroups
    })
  }, [theme])

  const clearCanvas = useCallback(() => {
    skipNextSave.current = true
    setNodes([])
    setEdges([])
    setGroups([])
    setThemeState('')
    setThemeNodeIds([])
    setAiMessage(null)
    setSynthesisReport(null)
    savePersisted({ nodes: [], edges: [], groups: [], theme: '', themeNodeIds: [] })
  }, [])

  const clearAiMessage = useCallback(() => setAiMessage(null), [])
  const clearSynthesisReport = useCallback(() => setSynthesisReport(null), [])

  return {
    nodes, edges, groups, theme, themeNodeIds, aiMessage, synthesisReport,
    getCanvas, setTheme, linkAllNodesToTheme,
    addNode, updateNode, deleteNode, moveNode,
    addEdge, deleteEdge, applyActions, clearCanvas, clearAiMessage, clearSynthesisReport,
  }
}
