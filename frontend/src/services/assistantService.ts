import { api } from './api'

export interface AssistantMessage {
  role: 'user' | 'assistant'
  content: string
}

/**
 * Thin wrapper over POST /api/assistant/chat.
 *
 * Stateless design: the full conversation history is sent each turn so the
 * backend never needs to track session state. Same pattern as calling an LLM
 * API directly, just routed through our backend so the API key stays private.
 */
export const assistantService = {
  async chat(history: AssistantMessage[], message: string): Promise<string> {
    const { data } = await api.post<{ reply: string }>('/assistant/chat', {
      history,
      message,
    })
    return data.reply
  },
}
