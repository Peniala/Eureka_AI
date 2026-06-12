import type { ActionRequest, AIResponse } from '../types'

const BASE_URL = '/api'

export async function executeAction(request: ActionRequest): Promise<AIResponse> {
  const response = await fetch(`${BASE_URL}/action`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail || `HTTP ${response.status}`)
  }

  return response.json()
}
