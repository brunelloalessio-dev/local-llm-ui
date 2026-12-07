import { contextBridge, ipcRenderer } from 'electron'
import type {
  ArchivioFile,
  ChatEvent,
  ChatStart,
  ExportResult,
  ImportaRisultato,
  LumeApi,
  Mode,
  OllamaStatus,
  PersistedState,
  RemoteInfo,
  CompattaRisultato,
  RewindResult,
  Settings
} from '../shared/types'

const api: LumeApi = {
  getState: (): Promise<PersistedState> => ipcRenderer.invoke('state:get'),
  saveSettings: (settings: Partial<Settings>): Promise<PersistedState> => ipcRenderer.invoke('settings:save', settings),
  ollamaStatus: (): Promise<OllamaStatus> => ipcRenderer.invoke('ollama:status'),
  unloadModel: (model: string): Promise<OllamaStatus> => ipcRenderer.invoke('ollama:unload', model),
  createConversation: (): Promise<PersistedState> => ipcRenderer.invoke('conversation:create'),
  renameConversation: (id: string, title: string): Promise<PersistedState> =>
    ipcRenderer.invoke('conversation:rename', id, title),
  deleteConversation: (id: string): Promise<PersistedState> => ipcRenderer.invoke('conversation:delete', id),
  fissaConversazione: (id: string, fissata: boolean): Promise<PersistedState> =>
    ipcRenderer.invoke('conversation:fissa', id, fissata),
  rewindLastTurn: (id: string): Promise<RewindResult> => ipcRenderer.invoke('conversation:rewind', id),
  compattaChat: (id: string): Promise<CompattaRisultato> => ipcRenderer.invoke('conversation:compatta', id),
  decidiMemoria: (conversationId: string, messageId: string, tieni: boolean): Promise<PersistedState> =>
    ipcRenderer.invoke('conversation:memoria', conversationId, messageId, tieni),
  setActive: (id: string): Promise<PersistedState> => ipcRenderer.invoke('conversation:active', id),
  patchConversation: (
    id: string,
    patch: { mode?: Mode; model?: string; webSearch?: boolean }
  ): Promise<PersistedState> => ipcRenderer.invoke('conversation:patch', id, patch),
  startChat: (request: ChatStart): void => {
    ipcRenderer.send('chat:start', request)
  },
  stopChat: (): void => {
    ipcRenderer.send('chat:stop')
  },
  onChatEvent: (callback: (event: ChatEvent) => void): (() => void) => {
    const listener = (_event: unknown, data: ChatEvent) => callback(data)
    ipcRenderer.on('chat:event', listener)
    return () => ipcRenderer.removeListener('chat:event', listener)
  },
  onCommand: (callback: (command: 'new-chat' | 'settings') => void): (() => void) => {
    const listener = (_event: unknown, command: 'new-chat' | 'settings') => callback(command)
    ipcRenderer.on('command', listener)
    return () => ipcRenderer.removeListener('command', listener)
  },
  exportMarkdown: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:export', defaultName, content),
  leggiArchivio: (): Promise<ArchivioFile> => ipcRenderer.invoke('archivio:leggi'),
  salvaFile: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:salva', defaultName, content),
  importaArchivio: (file: unknown): Promise<ImportaRisultato> => ipcRenderer.invoke('archivio:importa', file),
  pickPython: (): Promise<string | null> => ipcRenderer.invoke('dialog:python'),
  apriQuaderno: (id: string): Promise<{ ok: boolean; errore?: string }> => ipcRenderer.invoke('quaderno:apri', id),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open', url),
  remoteInfo: (): Promise<RemoteInfo> => ipcRenderer.invoke('remote:info')
}

contextBridge.exposeInMainWorld('lume', api)
