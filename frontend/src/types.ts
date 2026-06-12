export interface Node {
  id: string
  text: string
  x: number
  y: number
  color: string
  group: string | null
  isAiGenerated: boolean
  isOutlier: boolean
}

export interface Edge {
  id: string
  from: string
  to: string
}

export interface Group {
  id: string
  label: string
  color: string
  nodeIds: string[]
}

export interface CanvasState {
  nodes: Node[]
  edges: Edge[]
  groups: Group[]
}

export type ActionType =
  | 'find_theme'
  | 'amplify'
  | 'suggest'
  | 'connect'
  | 'cluster'
  | 'label'
  | 'clean'
  | 'synthesize'
  | 'ask'

export interface ActionRequest {
  action: ActionType
  canvas: CanvasState
  theme?: string
  target_node_id?: string
  question?: string
}

export interface AIActionData {
  [key: string]: unknown
}

export interface AIAction {
  type: string
  data: AIActionData
}

export interface AIResponse {
  actions: AIAction[]
  message?: string
  theme?: string
}
