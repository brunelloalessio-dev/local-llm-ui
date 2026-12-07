import { contextBridge, ipcRenderer } from 'electron'
import { NOMI_OPERAZIONI, OPERAZIONI, type NomeOperazione, type Operazione } from '../shared/operazioni'
import type { ChatEvent, ChatStart, Comando, ExportResult, LumeApi, RemoteInfo } from '../shared/types'

const operazioni = Object.fromEntries(
  NOMI_OPERAZIONI.map((nome) => [
    nome,
    (...argomenti: unknown[]) =>
      ipcRenderer.invoke('operazione', nome, (OPERAZIONI[nome] as Operazione).corpo(...argomenti))
  ])
)

/** Quello che esiste solo nella finestra del Mac. */
const soloMac: Omit<LumeApi, NomeOperazione | 'kind'> = {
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
  onCommand: (callback: (command: Comando) => void): (() => void) => {
    const listener = (_event: unknown, command: Comando) => callback(command)
    ipcRenderer.on('command', listener)
    return () => ipcRenderer.removeListener('command', listener)
  },
  exportMarkdown: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:export', defaultName, content),
  salvaFile: (defaultName: string, content: string): Promise<ExportResult> =>
    ipcRenderer.invoke('dialog:salva', defaultName, content),
  pickPython: (): Promise<string | null> => ipcRenderer.invoke('dialog:python'),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('shell:open', url),
  remoteInfo: (): Promise<RemoteInfo> => ipcRenderer.invoke('remote:info'),
  guardaPercorsi: (testo, gia, modello) => ipcRenderer.invoke('file:guarda', testo, gia, modello),
  preparazione: {
    stato: (ricontrolla) => ipcRenderer.invoke('preparazione', 'stato', ricontrolla),
    scarica: (nome) => ipcRenderer.invoke('preparazione', 'scarica', nome),
    ferma: () => ipcRenderer.invoke('preparazione', 'ferma'),
    usa: (nome) => ipcRenderer.invoke('preparazione', 'usa', nome),
    prova: () => ipcRenderer.invoke('preparazione', 'prova'),
    preparaRicerca: () => ipcRenderer.invoke('preparazione', 'preparaRicerca'),
    primaVolta: () => ipcRenderer.invoke('preparazione', 'primaVolta'),
    sceltaFatta: () => ipcRenderer.invoke('preparazione', 'sceltaFatta')
  }
}

contextBridge.exposeInMainWorld('lume', { ...operazioni, ...soloMac } as unknown as LumeApi)
