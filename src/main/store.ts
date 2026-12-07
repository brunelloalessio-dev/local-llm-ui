import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import {
  DEFAULT_MODEL,
  LIMITS,
  type Conversation,
  type PersistedState,
  type Settings
} from '../shared/types'

function filePath(): string {
  return join(app.getPath('userData'), 'dati.json')
}

function defaultPython(): string {
  return join(app.getPath('home'), 'Documents', 'llm-locale', '.venv', 'bin', 'python')
}

export function defaultSettings(): Settings {
  return {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: defaultPython(),
    maxResults: 5,
    think: false
  }
}

function clampSettings(input: Partial<Settings> | undefined): Settings {
  const base = defaultSettings()
  const src = input || {}
  const numCtx = Number(src.numCtx ?? base.numCtx)
  const temperature = Number(src.temperature ?? base.temperature)
  const maxResults = Number(src.maxResults ?? base.maxResults)
  return {
    ollamaUrl: String(src.ollamaUrl || base.ollamaUrl).replace(/\/+$/, ''),
    defaultModel: String(src.defaultModel || base.defaultModel),
    numCtx: Number.isFinite(numCtx)
      ? Math.min(LIMITS.numCtxMax, Math.max(LIMITS.numCtxMin, Math.round(numCtx)))
      : base.numCtx,
    temperature: Number.isFinite(temperature) ? Math.min(2, Math.max(0, temperature)) : base.temperature,
    pythonPath: String(src.pythonPath || base.pythonPath),
    maxResults: Number.isFinite(maxResults)
      ? Math.min(LIMITS.maxResultsCap, Math.max(1, Math.round(maxResults)))
      : base.maxResults,
    think: Boolean(src.think)
  }
}

let data: PersistedState = {
  settings: {
    ollamaUrl: 'http://127.0.0.1:11434',
    defaultModel: DEFAULT_MODEL,
    numCtx: 16384,
    temperature: 0.4,
    pythonPath: '',
    maxResults: 5,
    think: false
  },
  conversations: [],
  activeId: null
}

function persist(): void {
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const target = filePath()
  const tmp = target + '.tmp'
  writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8')
  renameSync(tmp, target)
}

function leggi(percorso: string): PersistedState | null {
  try {
    const parsed = JSON.parse(readFileSync(percorso, 'utf8')) as Partial<PersistedState>
    return {
      settings: clampSettings(parsed.settings),
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      activeId: parsed.activeId ?? null
    }
  } catch {
    return null
  }
}

export function loadStore(): PersistedState {
  const target = filePath()
  if (!existsSync(target)) {
    const precedente = join(app.getPath('appData'), 'Grok Locale', 'dati.json')
    const importato = existsSync(precedente) ? leggi(precedente) : null
    data = importato ?? { settings: defaultSettings(), conversations: [], activeId: null }
    persist()
    return data
  }
  const letto = leggi(target)
  if (letto) {
    data = letto
  } else {
    const broken = target.replace(/\.json$/, `.corrotto-${Date.now()}.json`)
    try {
      renameSync(target, broken)
    } catch {
      /* se non si rinomina, si sovrascrive comunque con uno stato pulito */
    }
    data = { settings: defaultSettings(), conversations: [], activeId: null }
    persist()
  }
  return data
}

export function getState(): PersistedState {
  return data
}

export function getSettings(): Settings {
  return data.settings
}

export function updateSettings(partial: Partial<Settings>): Settings {
  data.settings = clampSettings({ ...data.settings, ...partial })
  persist()
  return data.settings
}

export function sortedConversations(): Conversation[] {
  return [...data.conversations].sort((a, b) => b.updatedAt - a.updatedAt)
}

export function getConversation(id: string): Conversation | null {
  return data.conversations.find((c) => c.id === id) ?? null
}

export function createConversation(): Conversation {
  const now = Date.now()
  const conversation: Conversation = {
    id: crypto.randomUUID(),
    title: 'Nuova chat',
    mode: 'chat',
    model: data.settings.defaultModel,
    webSearch: false,
    createdAt: now,
    updatedAt: now,
    messages: [],
    transcript: []
  }
  data.conversations.unshift(conversation)
  data.activeId = conversation.id
  persist()
  return conversation
}

export function renameConversation(id: string, title: string): Conversation | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  const cleaned = title.replace(/\s+/g, ' ').trim().slice(0, 80)
  conversation.title = cleaned || 'Nuova chat'
  conversation.updatedAt = Date.now()
  persist()
  return conversation
}

export function deleteConversation(id: string): string | null {
  data.conversations = data.conversations.filter((c) => c.id !== id)
  if (data.activeId === id) {
    data.activeId = sortedConversations()[0]?.id ?? null
  }
  persist()
  return data.activeId
}

export function setActive(id: string | null): void {
  data.activeId = id
  persist()
}

export function saveConversation(conversation: Conversation): void {
  const index = data.conversations.findIndex((c) => c.id === conversation.id)
  conversation.updatedAt = Date.now()
  if (index === -1) data.conversations.unshift(conversation)
  else data.conversations[index] = conversation
  data.activeId = conversation.id
  persist()
}
