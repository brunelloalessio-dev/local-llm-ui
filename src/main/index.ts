import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell } from 'electron'
import { existsSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { ChatStart, Settings } from '../shared/types'
import { controllaAggiornamenti } from './aggiorna'
import { compattaConversazione, startChat, stopChat } from './chat'
import { preparaPercorsi } from './percorsi'
import { applicaRete, remoteInfo, startRemote, stopRemote } from './remote'
import { ollamaStatus, unloadModel } from './ollama'
import {
  allineaQuaderni,
  createConversation,
  decidiMemoria,
  deleteConversation,
  esportaArchivio,
  fileQuaderno,
  fissaConversazione,
  getSettings,
  importaArchivio,
  rewindLastTurn,
  getState,
  loadStore,
  renameConversation,
  saveConversation,
  setActive,
  sortedConversations,
  updateSettings
} from './store'

let mainWindow: BrowserWindow | null = null

function snapshot() {
  allineaQuaderni()
  const state = getState()
  return {
    settings: state.settings,
    conversations: sortedConversations(),
    activeId: state.activeId
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    show: false,
    title: 'Lume',
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 18 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.session.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'media')
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  const menu = Menu.buildFromTemplate([
    {
      label: 'Lume',
      submenu: [
        { role: 'about', label: 'Informazioni su Lume' },
        {
          label: 'Cerca aggiornamenti…',
          click: () => void controllaAggiornamenti(mainWindow, true)
        },
        { type: 'separator' },
        { role: 'hide', label: 'Nascondi Lume' },
        { role: 'hideOthers', label: 'Nascondi le altre' },
        { role: 'unhide', label: 'Mostra tutto' },
        { type: 'separator' },
        { role: 'quit', label: 'Esci da Lume' }
      ]
    },
    {
      label: 'Modifica',
      submenu: [
        { role: 'undo', label: 'Annulla' },
        { role: 'redo', label: 'Ripeti' },
        { type: 'separator' },
        { role: 'cut', label: 'Taglia' },
        { role: 'copy', label: 'Copia' },
        { role: 'paste', label: 'Incolla' },
        { role: 'selectAll', label: 'Seleziona tutto' }
      ]
    },
    {
      label: 'Conversazione',
      submenu: [
        {
          label: 'Nuova chat',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow?.webContents.send('command', 'new-chat')
        },
        {
          label: 'Impostazioni',
          accelerator: 'CmdOrCtrl+,',
          click: () => mainWindow?.webContents.send('command', 'settings')
        }
      ]
    },
    {
      label: 'Finestra',
      submenu: [
        { role: 'minimize', label: 'Contrai' },
        { role: 'zoom', label: 'Zoom' },
        { role: 'close', label: 'Chiudi' }
      ]
    }
  ])
  Menu.setApplicationMenu(menu)
}

app.setName('Lume')
preparaPercorsi()

// Due copie sulla stessa cartella dati si sovrascriverebbero le chat.
const unica = app.requestSingleInstanceLock()
if (!unica) app.quit()

app.on('second-instance', () => {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.focus()
})

function iconaDock(): string | null {
  // L'app installata usa l'icona del bundle: macOS la taglia a squircle.
  // setIcon mostra il bitmap com'è, quindi solo in sviluppo passiamo
  // l'immagine che il sistema ha già sagomato.
  if (app.isPackaged || process.platform !== 'darwin') return null
  const candidati = [join(app.getAppPath(), 'build', 'icon-dock.png'), join(process.cwd(), 'build', 'icon-dock.png')]
  return candidati.find((percorso) => existsSync(percorso)) ?? null
}

app.whenReady().then(() => {
  if (!unica) return
  const percorso = iconaDock()
  if (percorso) {
    const icona = nativeImage.createFromPath(percorso)
    if (!icona.isEmpty()) app.dock?.setIcon(icona)
  }
  loadStore()
  startRemote()
  createWindow()
  setTimeout(() => void controllaAggiornamenti(mainWindow, false), 4000)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopRemote()
})

ipcMain.handle('state:get', () => snapshot())

ipcMain.handle('settings:save', (_event, partial: Partial<Settings>) => {
  updateSettings(partial)
  applicaRete()
  return snapshot()
})

ipcMain.handle('ollama:status', async () => ollamaStatus(getSettings()))

ipcMain.handle('ollama:unload', async (_event, model: string) => {
  const settings = getSettings()
  const name = String(model || settings.defaultModel)
  try {
    await unloadModel(settings, name)
  } catch (error) {
    const status = await ollamaStatus(settings)
    const message = error instanceof Error ? error.message : String(error)
    return { ...status, error: message }
  }
  return ollamaStatus(settings)
})

ipcMain.handle('conversation:create', () => {
  createConversation()
  return snapshot()
})

ipcMain.handle('conversation:rename', (_event, id: string, title: string) => {
  renameConversation(id, title)
  return snapshot()
})

ipcMain.handle('conversation:delete', (_event, id: string) => {
  deleteConversation(id)
  return snapshot()
})

ipcMain.handle('conversation:fissa', (_event, id: string, fissata: boolean) => {
  fissaConversazione(id, Boolean(fissata))
  return snapshot()
})

ipcMain.handle('quaderno:apri', async (_event, id: string) => {
  const percorso = fileQuaderno(String(id || ''))
  if (!percorso) return { ok: false, errore: 'Salva il quaderno, poi aprilo sul Mac.' }
  const errore = await shell.openPath(percorso)
  if (errore) return { ok: false, errore: 'Il file non si apre.' }
  return { ok: true }
})

ipcMain.handle('conversation:compatta', async (_event, id: string) => {
  const result = await compattaConversazione(String(id || ''))
  return { ...result, state: snapshot() }
})

ipcMain.handle('conversation:rewind', (_event, id: string) => {
  const result = rewindLastTurn(id)
  return {
    text: result?.text ?? null,
    image: result?.image ?? null,
    documento: result?.documento ?? null,
    documenti: result?.documenti ?? [],
    state: snapshot()
  }
})

ipcMain.handle('archivio:leggi', () => esportaArchivio())

ipcMain.handle('archivio:importa', (_event, raw: unknown) => {
  const result = importaArchivio(raw)
  return { ...result, state: snapshot() }
})

ipcMain.handle('conversation:memoria', (_event, conversationId: string, messageId: string, tieni: boolean) => {
  decidiMemoria(conversationId, messageId, tieni)
  return snapshot()
})

ipcMain.handle('conversation:active', (_event, id: string) => {
  setActive(id)
  return snapshot()
})

ipcMain.handle('conversation:patch', (_event, id: string, patch: { mode?: ConversationPatch['mode']; model?: string; webSearch?: boolean }) => {
  const state = getState()
  const conversation = state.conversations.find((item) => item.id === id)
  if (!conversation) return snapshot()
  if (patch.mode) conversation.mode = patch.mode
  if (typeof patch.model === 'string' && patch.model) {
    conversation.model = patch.model
    updateSettings({ defaultModel: patch.model })
  }
  if (typeof patch.webSearch === 'boolean') conversation.webSearch = patch.webSearch
  saveConversation(conversation)
  return snapshot()
})

ipcMain.handle('remote:info', () => remoteInfo())

ipcMain.on('chat:start', (event, request: ChatStart) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return
  void startChat((payload) => {
    if (!win.isDestroyed()) win.webContents.send('chat:event', payload)
  }, request)
})

ipcMain.on('chat:stop', () => {
  stopChat()
})

ipcMain.handle('dialog:export', async (event, defaultName: string, content: string) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: 'Esporta la risposta',
    defaultPath: sanitizeName(defaultName),
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  }
  const result = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return { ok: false, canceled: true }
  const file = result.filePath.endsWith('.md') ? result.filePath : `${result.filePath}.md`
  writeFileSync(file, content.endsWith('\n') ? content : `${content}\n`, 'utf8')
  return { ok: true, path: file }
})

ipcMain.handle('dialog:salva', async (event, defaultName: string, content: string) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const nome = String(defaultName || 'lume-archivio').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim().slice(0, 80) || 'lume-archivio'
  const options = {
    title: 'Salva la copia',
    defaultPath: nome.endsWith('.json') ? nome : `${nome}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }]
  }
  const result = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return { ok: false, canceled: true }
  const file = result.filePath.endsWith('.json') ? result.filePath : `${result.filePath}.json`
  writeFileSync(file, content.endsWith('\n') ? content : `${content}\n`, 'utf8')
  return { ok: true, path: file }
})

ipcMain.handle('dialog:python', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: 'Scegli il Python del kit',
    message: 'Seleziona l\'eseguibile Python del venv, di solito .venv/bin/python.',
    properties: ['openFile'] as 'openFile'[],
    defaultPath: getSettings().pythonPath
  }
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (result.canceled || !result.filePaths[0]) return null
  return result.filePaths[0]
})

ipcMain.handle('shell:open', async (_event, url: string) => {
  if (typeof url !== 'string') return
  if (!url.startsWith('http://') && !url.startsWith('https://')) return
  await shell.openExternal(url)
})

function sanitizeName(name: string): string {
  const clean = (name || 'risposta')
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
    .slice(0, 60)
  return `${clean || 'risposta'}.md`
}

type ConversationPatch = {
  mode?: 'chat' | 'digest' | 'recap' | 'analisi'
}
