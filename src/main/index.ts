/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, nativeTheme, Notification, screen, shell, Tray, type MenuItemConstructorOptions } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { testoPronta } from '../shared/automazioni'
import type { Corpo, NomeOperazione } from '../shared/operazioni'
import { FINESTRA_MINIMA, finestraDaRiaprire, type MisureFinestra } from '../shared/finestra'
import type { ChatStart, Comando, GiaAllegati, PreparazioneApi } from '../shared/types'
import { controllaAggiornamenti } from './aggiorna'
import { avviaAutomazioni, type Pronta } from './automazioni'
import { rinnovaAvvio } from './avvio'
import { OCCUPATO, rispostaInCorso, startChat, stopChat } from './chat'
import { guardaPercorsi } from './fileDelComputer'
import { ascolta, pubblica } from './flusso'
import { preparaPercorsi, pythonDiPartenza } from './percorsi'
import { PREPARAZIONE } from './preparazione'
import { applicaRete, remoteInfo, startRemote, stopRemote } from './remote'
import { creaServizio } from './servizio'
import { getConversation, getSettings, loadStore } from './store'

/** The window, if open, and the tray icon (not on Mac). */
let mainWindow: BrowserWindow | null = null
let vassoio: Tray | null = null
const suMac = process.platform === 'darwin'

/** Where the window's size and position are kept. */
const fileFinestra = () => join(app.getPath('userData'), 'finestra.json')

/**
 * The saved window geometry.
 *
 * @returns it, or null if missing or no longer on any screen
 */
function misureSalvate(): MisureFinestra | null {
  try {
    const salvata = JSON.parse(readFileSync(fileFinestra(), 'utf8')) as unknown
    return finestraDaRiaprire(salvata, screen.getAllDisplays().map((schermo) => schermo.workArea))
  } catch {
    return null
  }
}

/**
 * Remembers the window geometry; failures are ignored.
 *
 * @param finestra - the window being closed
 */
function salvaMisure(finestra: BrowserWindow): void {
  try {
    const misure: MisureFinestra = { ...finestra.getNormalBounds(), massimizzata: finestra.isMaximized() }
    writeFileSync(fileFinestra(), JSON.stringify(misure), 'utf8')
  } catch {
    /* next time it opens at the default size */
  }
}

/** Creates the main window, locked down to its own page, and sets the menu. */
function createWindow(): void {
  const prima = misureSalvate()
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    ...(prima ? { x: prima.x, y: prima.y, width: prima.width, height: prima.height } : {}),
    minWidth: FINESTRA_MINIMA.width,
    minHeight: FINESTRA_MINIMA.height,
    show: false,
    title: 'Fioca',
    backgroundColor: '#0a0a0a',
    // The Mac has the three dots inside the window; elsewhere the system bar stays, menu hidden.
    ...(suMac
      ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 16, y: 18 } }
      : { autoHideMenuBar: true }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  const finestra = mainWindow
  finestra.once('ready-to-show', () => {
    if (prima?.massimizzata) finestra.maximize()
    finestra.show()
  })
  finestra.on('close', () => salvaMisure(finestra))
  // A closed window cannot be used again: the menu and notifications open another.
  finestra.on('closed', () => {
    if (mainWindow === finestra) mainWindow = null
  })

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

  Menu.setApplicationMenu(Menu.buildFromTemplate(vociMenu()))
}

/**
 * The application menu, in Italian.
 *
 * @returns the template, which differs slightly outside the Mac
 */
function vociMenu(): MenuItemConstructorOptions[] {
  const aggiornamenti: MenuItemConstructorOptions = {
    label: 'Cerca aggiornamenti…',
    click: () => void controllaAggiornamenti(mainWindow, true)
  }
  const esci: MenuItemConstructorOptions = { role: 'quit', label: 'Esci da Fioca' }
  const separa: MenuItemConstructorOptions = { type: 'separator' }
  return [
    {
      label: 'Fioca',
      submenu: suMac
        ? [
            { role: 'about', label: 'Informazioni su Fioca' },
            aggiornamenti,
            separa,
            { role: 'hide', label: 'Nascondi Fioca' },
            { role: 'hideOthers', label: 'Nascondi le altre' },
            { role: 'unhide', label: 'Mostra tutto' },
            separa,
            esci
          ]
        : [aggiornamenti, separa, esci]
    },
    {
      label: 'Modifica',
      submenu: [
        { role: 'undo', label: 'Annulla' },
        { role: 'redo', label: 'Ripeti' },
        separa,
        { role: 'cut', label: 'Taglia' },
        { role: 'copy', label: 'Copia' },
        { role: 'paste', label: 'Incolla' },
        { role: 'selectAll', label: 'Seleziona tutto' }
      ]
    },
    {
      label: 'Vista',
      submenu: [
        { role: 'zoomIn', label: 'Testo più grande' },
        { role: 'zoomOut', label: 'Testo più piccolo' },
        { role: 'resetZoom', label: 'Dimensione normale' }
      ]
    },
    {
      label: 'Conversazione',
      submenu: [
        {
          label: 'Nuova chat',
          accelerator: 'CmdOrCtrl+N',
          click: () => comando('new-chat')
        },
        {
          label: 'Impostazioni',
          accelerator: 'CmdOrCtrl+,',
          click: () => comando('settings')
        }
      ]
    },
    {
      label: 'Finestra',
      submenu: [
        { role: 'minimize', label: 'Contrai' },
        ...(suMac ? [{ role: 'zoom' as const, label: 'Zoom' }] : []),
        { role: 'close', label: 'Chiudi' }
      ]
    }
  ]
}

/** Brings the window to the front, creating it if closed. */
function mostraFinestra(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

/**
 * Sends a command to the page, opening the window first if needed.
 *
 * @param nome - for example `new-chat` or `apri:<chat id>`
 */
function comando(nome: Comando): void {
  const eraChiusa = !mainWindow
  mostraFinestra()
  const finestra = mainWindow
  if (!finestra) return
  /** Sends the command, if the window still exists. */
  const manda = () => {
    if (!finestra.isDestroyed()) finestra.webContents.send('command', nome)
  }
  // Just reopened, the page is not listening yet: a moment later it is.
  if (eraChiusa) finestra.webContents.once('did-finish-load', () => setTimeout(manda, 600))
  else manda()
}

/** Kept aside: a garbage-collected notification no longer responds to clicks. */
const avvisi = new Map<string, Notification>()

/**
 * Notifies that an automation has written its chat.
 *
 * @param pronta - the automation and its chat
 */
function avvisaPronta({ automazione, chatId }: Pronta): void {
  // With the window in front, the new chat is already visible.
  if (!Notification.isSupported() || mainWindow?.isFocused()) return
  const avviso = new Notification({ title: 'Fioca', body: testoPronta(automazione) })
  // It opens that very chat, even if the click comes the next day.
  avviso.on('click', () => (getConversation(chatId) ? comando(`apri:${chatId}`) : mostraFinestra()))
  avvisi.set(automazione.id, avviso)
  avviso.show()
}

/** Outside the Mac there is no Dock: Fioca stays on in the notification area, for the phone. */
function creaVassoio(): void {
  if (suMac) return
  const file = app.isPackaged ? join(process.resourcesPath, 'icona.png') : join(app.getAppPath(), 'build', 'icon.png')
  const icona = nativeImage.createFromPath(file)
  if (icona.isEmpty()) return
  vassoio = new Tray(icona.resize({ width: 32, height: 32 }))
  vassoio.setToolTip('Fioca è accesa')
  vassoio.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Apri Fioca', click: mostraFinestra },
      { type: 'separator' },
      { label: 'Esci', click: () => app.quit() }
    ])
  )
  vassoio.on('click', mostraFinestra)
}

// * The internal name stays «Lume»: it must not be renamed.
app.setName('Lume')
if (process.platform === 'win32') app.setAppUserModelId('app.lume.desktop')
preparaPercorsi()

// Two copies on the same data folder would overwrite each other's chats.
const unica = app.requestSingleInstanceLock()
if (!unica) app.quit()

app.on('second-instance', () => {
  if (app.isReady()) mostraFinestra()
})

/**
 * The Dock icon to set while developing.
 *
 * @returns the image path, or null when nothing has to be set
 */
function iconaDock(): string | null {
  // The installed app uses the bundle icon, which macOS cuts into a squircle. setIcon shows the
  // bitmap as it is, so only in development do we pass the already shaped image.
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
  if (!suMac) nativeTheme.themeSource = 'dark'
  loadStore()
  rinnovaAvvio(getSettings().apriAllAvvio)
  app.setAboutPanelOptions({ applicationName: 'Fioca' })
  startRemote()
  createWindow()
  creaVassoio()
  avviaAutomazioni(avvisaPronta)
  setTimeout(() => void controllaAggiornamenti(mainWindow, false), 4000)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Closing the window does not turn Fioca off: the phone stays connected.
app.on('window-all-closed', () => {
  if (!suMac && !vassoio) app.quit()
})

app.on('before-quit', () => {
  stopRemote()
})

// The channels the window's preload talks to follow.
const servizio = creaServizio(() => applicaRete())

ipcMain.handle('operazione', (_event, nome: NomeOperazione, corpo: Corpo) => {
  if (!Object.hasOwn(servizio, nome)) throw new Error('Operazione sconosciuta.')
  return servizio[nome](corpo || {}, { remoto: false })
})

ipcMain.handle('remote:info', () => remoteInfo())

// Window only: downloading models and installing libraries does not go through the network.
ipcMain.handle('preparazione', (_event, nome: string, valore?: unknown) => {
  if (!Object.hasOwn(PREPARAZIONE, nome)) throw new Error('Operazione sconosciuta.')
  return (PREPARAZIONE[nome as keyof PreparazioneApi] as (valore: unknown) => unknown)(valore)
})

// Window only, as above: nobody on the network must be able to ask for a file.
ipcMain.handle('file:guarda', (event, testo: string, gia: GiaAllegati, modello: string) =>
  guardaPercorsi(BrowserWindow.fromWebContents(event.sender), testo, gia, modello)
)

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
    message: `Seleziona il Python della ricerca, di solito ${pythonDiPartenza()}.`,
    properties: ['openFile', 'showHiddenFiles'] as ('openFile' | 'showHiddenFiles')[],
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

/**
 * A safe file name for exporting an answer.
 *
 * @param name - the suggested name
 * @returns it cleaned and cut, ending in `.md`
 */
function sanitizeName(name: string): string {
  const clean = (name || 'risposta')
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
    .slice(0, 60)
  return `${clean || 'risposta'}.md`
}
