import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell } from 'electron'
import { existsSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import type { ChatStart } from '../shared/types'
import { controllaAggiornamenti } from './aggiorna'
import { OCCUPATO, rispostaInCorso, startChat, stopChat } from './chat'
import { avviaDigest } from './digest'
import { ascolta, pubblica } from './flusso'
import { preparaPercorsi } from './percorsi'
import { applicaRete, remoteInfo, startRemote, stopRemote } from './remote'
import { creaServizio } from './servizio'
import { getSettings, loadStore } from './store'

let mainWindow: BrowserWindow | null = null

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
      sandbox: true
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
  avviaDigest()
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

const servizio = creaServizio(() => applicaRete())

ipcMain.handle('operazione', (_event, nome: NomeOperazione, corpo: Corpo) => {
  if (!Object.hasOwn(servizio, nome)) throw new Error('Operazione sconosciuta.')
  return servizio[nome](corpo || {}, { remoto: false })
})

ipcMain.handle('remote:info', () => remoteInfo())

ascolta((payload) => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('chat:event', payload)
})

ipcMain.on('chat:start', (event, request: ChatStart) => {
  if (rispostaInCorso()) {
    event.sender.send('chat:event', {
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: OCCUPATO,
      occupato: true
    })
    return
  }
  void startChat(pubblica, request)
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
