export type Mode = 'chat' | 'digest' | 'recap' | 'analisi'

export const MODES: { id: Mode; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'digest', label: 'Digest notizie' },
  { id: 'recap', label: 'Recap' },
  { id: 'analisi', label: 'Analisi' }
]

export type Settings = {
  ollamaUrl: string
  defaultModel: string
  numCtx: number
  temperature: number
  pythonPath: string
  maxResults: number
  think: boolean
}

export type ToolTrace = {
  id: string
  name: 'web_search' | 'fetch_page'
  label: string
  detail: string
}

export type UiMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking?: string
  traces?: ToolTrace[]
  error?: string
}

export type OllamaToolCall = {
  id?: string
  function: {
    name: string
    arguments: Record<string, unknown>
  }
}

export type OllamaMessage = {
  role: 'user' | 'assistant' | 'tool'
  content: string
  thinking?: string
  tool_calls?: OllamaToolCall[]
  tool_name?: string
  /** Messaggio interno (sollecito): va al modello, non in chat. */
  hidden?: boolean
}

export type Conversation = {
  id: string
  title: string
  mode: Mode
  model: string
  webSearch: boolean
  createdAt: number
  updatedAt: number
  messages: UiMessage[]
  transcript: OllamaMessage[]
}

export type PersistedState = {
  settings: Settings
  conversations: Conversation[]
  activeId: string | null
}

export type OllamaStatus = {
  online: boolean
  models: string[]
  loaded: string[]
  error?: string
}

export type ChatStart = {
  conversationId: string
  userId: string
  assistantId: string
  text: string
  mode: Mode
  model: string
  webSearch: boolean
}

export type ChatEvent =
  | { type: 'thinking'; conversationId: string; messageId: string; delta: string }
  | { type: 'token'; conversationId: string; messageId: string; delta: string }
  | { type: 'trace'; conversationId: string; messageId: string; trace: ToolTrace }
  | { type: 'activity'; conversationId: string; text: string }
  | { type: 'done'; conversation: Conversation }
  | { type: 'error'; conversationId: string; messageId: string; message: string; conversation?: Conversation }
  | { type: 'aborted'; conversation: Conversation }

export type ExportResult = { ok: boolean; path?: string; canceled?: boolean }

export const DEFAULT_MODEL = 'gemma4:26b-a4b-it-qat'

export const LIMITS = {
  maxRounds: 8,
  maxResultsCap: 8,
  numCtxMin: 1024,
  numCtxMax: 131072
}

export type LumeApi = {
  getState: () => Promise<PersistedState>
  saveSettings: (settings: Partial<Settings>) => Promise<PersistedState>
  ollamaStatus: () => Promise<OllamaStatus>
  createConversation: () => Promise<PersistedState>
  renameConversation: (id: string, title: string) => Promise<PersistedState>
  deleteConversation: (id: string) => Promise<PersistedState>
  setActive: (id: string) => Promise<PersistedState>
  patchConversation: (
    id: string,
    patch: { mode?: Mode; model?: string; webSearch?: boolean }
  ) => Promise<PersistedState>
  startChat: (request: ChatStart) => void
  stopChat: () => void
  onChatEvent: (callback: (event: ChatEvent) => void) => () => void
  onCommand: (callback: (command: 'new-chat' | 'settings') => void) => () => void
  exportMarkdown: (defaultName: string, content: string) => Promise<ExportResult>
  pickPython: () => Promise<string | null>
  openExternal: (url: string) => Promise<void>
  kind?: 'remote'
  remoteInfo?: () => Promise<RemoteInfo>
}

export type RemoteInfo = {
  role: 'host' | 'client'
  lanLink: string | null
  publicLink: string | null
}
