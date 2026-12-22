/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
import { handleVoice } from './piper'
import './copiesWindow'
import { copyBeforeUpdate } from './storage/updateCopy'
import { killVoice } from './voice'
import './windowOnly'
import { lockNow, startLock } from './lock'
import { boundedText } from '../shared/validate'
import {
  forwardToQuick,
  hideQuick,
  registerQuickIpc,
  registerQuickShortcut,
  toggleQuick,
  unregisterQuickShortcut
} from './quickWindow'
import { quickAccelerator, quickKeysLabel, type QuickShortcut } from '../shared/quickShortcut'
import { longReplyChat, noteWindowReply } from './longReply'
import { asksSmallWindow, startAddresses } from './openAddress'
import { registerOriginals } from './originals'
import { registerTalkIpc } from './talkBall'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  nativeImage,
  nativeTheme,
  Notification,
  type IpcMainEvent,
  shell,
  Tray
} from 'electron'
import { writeFileSync } from 'fs'
import { join } from 'path'
import { doneMessage } from '../shared/automations'
import type { Body, OperationName } from '../shared/operations'
import { MIN_WINDOW } from '../shared/windowBounds'
import { savedBounds, saveBounds } from './windowBounds'
import type { ChatEvent, ChatStart, Command, AlreadyAttached, SetupApi } from '../shared/types'
import { checkForUpdates } from './updater'
import { autoCopyStatus, startAutoCopy } from './autoCopy'
import { startRecordingSweep } from './storage/recordings'
import { startMeaningIndex } from './semanticIdle'
import { recoverUnfinished, saveBeforeQuit } from './reply/unfinished'
import { startAutomations, type Finished } from './automationRunner'
import { alsoToTelegram, startTelegram } from './bot/telegramResults'
import { dockIcon } from './dockIcon'
import { setAppMenu, trayMenu } from './appMenu'
import { createMacTray, followLessMotion, followWriting } from './trayBreath'
import { computerTexts, onLanguageChange } from './language'
import { renewLoginItem } from './loginItem'
import { busyMessage, replyInProgress, startChat, stopChat } from './chat'
import { inspectPaths } from './computerFiles'
import { stopServers } from './mcp/servers'
import { handleMcp } from './mcp/ipc'
import { exportChatPdf } from './exportPdf'
import { exportChatDocx } from './exportDocx'
import { shareChat } from './shareChat'
import { startTimers, type Rang } from './timers'
import { subscribe, publish } from './eventStream'
import { setUpPaths, defaultPython } from './paths'
import { SETUP } from './setup'
import { hasAdHocSignature } from './signature'
import { applyNetwork, remoteInfo, startRemote, stopRemote } from './remote'
import { createService } from './service'
import { getConversation, getSettings, getState, loadStore, updateSettings } from './store'

/** The window, if open, and the tray icon (not on Mac). */
let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
const onMac = process.platform === 'darwin'

/** Creates the main window, locked down to its own page, and sets the menu. */
function createWindow(): void {
  const previous = savedBounds()
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    ...(previous ? { x: previous.x, y: previous.y, width: previous.width, height: previous.height } : {}),
    minWidth: MIN_WINDOW.width,
    minHeight: MIN_WINDOW.height,
    show: false,
    title: 'Fioca',
    backgroundColor: '#0a0a0a',
    // The Mac has the three dots inside the window; elsewhere the system bar stays, menu hidden.
    ...(onMac
      ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 16, y: 18 } }
      : { autoHideMenuBar: true }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  const window = mainWindow
  window.once('ready-to-show', () => {
    if (previous?.massimizzata) window.maximize()
    // ! The tests set this: the window is never shown, so a run cannot come in front of what the
    // ! person is doing. It still loads and answers to the test (Playwright drives it by script).
    if (!process.env.LUME_NO_FOCUS) window.show()
  })
  window.on('close', () => saveBounds(window))
  // A closed window cannot be used again: the menu and notifications open another.
  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null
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

  drawMenus()
}

/** Sets, in the current language, the menu at the top and the one of the notification area. */
function drawMenus(): void {
  setAppMenu({ checkUpdates: () => void checkForUpdates(mainWindow, true), send: sendCommand, lockNow })
  if (!tray) return
  const { menu, tooltip } = trayMenu(
    showWindow,
    () => app.quit(),
    onMac
      ? {
          ask: toggleQuick,
          newChat: () => sendCommand('new-chat'),
          keys: quickAccelerator(getSettings().quickShortcut, true)
        }
      : null
  )
  tray.setToolTip(tooltip)
  tray.setContextMenu(menu)
}

// Set when the store is loaded, in `registerQuickShortcut` below: the settings are not read yet here.
let quickChoice: QuickShortcut | null = null

/** Moves the global shortcut when the choice in the settings changed, and redraws the menu that shows its keys. */
function applyQuickShortcut(): void {
  const choice = getSettings().quickShortcut
  if (choice === quickChoice) return
  if (registerQuickShortcut(choice)) quickChoice = choice
  else {
    // The keys belong to another app: the old ones stay, and so does the choice shown in the settings.
    const keys = quickKeysLabel(choice, onMac)
    if (quickChoice) updateSettings({ quickShortcut: quickChoice })
    publish({ type: 'cambiato' })
    if (Notification.isSupported()) {
      new Notification({ title: 'Fioca', body: computerTexts().computer.shortcutTaken(keys) }).show()
    }
  }
  drawMenus()
}

/** Brings the window to the front, creating it if closed. */
function showWindow(): void {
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
 * @param name - for example `new-chat` or `apri:<chat id>`
 */
function sendCommand(name: Command): void {
  const wasClosed = !mainWindow
  showWindow()
  const window = mainWindow
  if (!window) return
  /** Sends the command, if the window still exists. */
  const send = () => {
    if (!window.isDestroyed()) window.webContents.send('command', name)
  }
  // Just reopened, the page is not listening yet: a moment later it is.
  if (wasClosed) window.webContents.once('did-finish-load', () => setTimeout(send, 600))
  else send()
}

/** Kept aside: a garbage-collected notification no longer responds to clicks. */
const notifications = new Map<string, Notification>()

/**
 * Notifies that an automation has written its chat.
 *
 * @param finished - the automation and its chat
 */
function notifyFinished({ automazione: automation, chatId }: Finished): void {
  // With the window in front, the new chat is already visible.
  if (!Notification.isSupported() || mainWindow?.isFocused()) return
  const notification = new Notification({ title: 'Fioca', body: doneMessage(automation, computerTexts().automations) })
  // It opens that very chat, even if the click comes the next day.
  notification.on('click', () => (getConversation(chatId) ? sendCommand(`apri:${chatId}`) : showWindow()))
  notifications.set(automation.id, notification)
  notification.show()
}

/**
 * Notifies that a timer set in a chat ran out, if the window is behind.
 *
 * @param rang - the chat and what it was for
 */
function notifyTimer({ chatId, text }: Rang): void {
  // Looking at another chat is not seeing this one: the notification is skipped only when it is already open.
  const seen = mainWindow?.isFocused() && getState().activeId === chatId
  if (!Notification.isSupported() || seen) return
  const notification = new Notification({ title: 'Fioca', body: computerTexts().computer.timerRang(text) })
  notification.on('click', () => (getConversation(chatId) ? sendCommand(`apri:${chatId}`) : showWindow()))
  const key = `timer:${chatId}:${Date.now()}`
  notification.on('close', () => notifications.delete(key))
  notifications.set(key, notification)
  notification.show()
}

/**
 * Notifies that a long answer asked for from the window is ready, if the window is behind.
 *
 * @param event - what happened in a reply
 */
function notifyLongReply(event: ChatEvent): void {
  const chatId = longReplyChat(event, Date.now())
  if (!chatId || !Notification.isSupported() || mainWindow?.isFocused()) return
  const notification = new Notification({ title: 'Fioca', body: computerTexts().computer.replyReady })
  notification.on('click', () => sendCommand(`apri:${chatId}`))
  notifications.set(`reply:${chatId}`, notification)
  notification.show()
}

/** Outside the Mac there is no Dock: Fioca stays on in the notification area, for the phone. */
function createTray(): void {
  if (onMac) {
    tray = createMacTray()
    if (tray) drawMenus()
    return
  }
  const file = app.isPackaged ? join(process.resourcesPath, 'icona.png') : join(app.getAppPath(), 'build', 'icon.png')
  const icon = nativeImage.createFromPath(file)
  if (icon.isEmpty()) return
  tray = new Tray(icon.resize({ width: 32, height: 32 }))
  drawMenus()
  tray.on('click', showWindow)
}

// * The internal name stays «Lume»: it must not be renamed.
app.setName('Lume')
if (process.platform === 'win32') app.setAppUserModelId('app.lume.desktop')
setUpPaths()

// Two copies on the same data folder would overwrite each other's chats.
const isOnlyInstance = app.requestSingleInstanceLock()
if (!isOnlyInstance) app.quit()

app.on('second-instance', (_event, argv) => {
  // ! Not for the address of the small window, which on Windows arrives here: the big one would take the focus, and the
  // ! small one, which goes away when it loses it, was never seen.
  if (app.isReady() && !asksSmallWindow(argv)) showWindow()
})

app.whenReady().then(() => {
  if (!isOnlyInstance) return
  const path = dockIcon()
  if (path) {
    const icon = nativeImage.createFromPath(path)
    if (!icon.isEmpty()) app.dock?.setIcon(icon)
  }
  if (!onMac) nativeTheme.themeSource = 'dark'
  // ! Before the store is read: it may rewrite the file the previous version left.
  copyBeforeUpdate()
  loadStore()
  // An answer the last launch left half written (a crash, a forced quit) is closed with «Continue».
  recoverUnfinished()
  renewLoginItem(getSettings().apriAllAvvio)
  app.setAboutPanelOptions({ applicationName: 'Fioca' })
  startLock()
  startRemote()
  createWindow()
  createTray()
  onLanguageChange(drawMenus)
  startAutomations(alsoToTelegram(notifyFinished))
  startTelegram()
  startAutoCopy()
  startRecordingSweep()
  startMeaningIndex()
  startTimers(notifyTimer)
  subscribe(notifyLongReply)
  quickChoice = getSettings().quickShortcut
  registerQuickShortcut(quickChoice)
  app.on('will-quit', unregisterQuickShortcut)
  startAddresses((text) => sendCommand(`ask:${text}`), toggleQuick)
  setTimeout(() => void checkForUpdates(mainWindow, false), 4000)
  app.on('activate', () => {
    // The hidden small window also counts as a window: look at the main one.
    if (!mainWindow || mainWindow.isDestroyed()) createWindow()
  })
})

// Closing the window does not turn Fioca off: the phone stays connected.
app.on('window-all-closed', () => {
  if (!onMac && !tray) app.quit()
})

app.on('before-quit', () => {
  saveBeforeQuit()
  killVoice()
  stopRemote()
  stopServers()
})

// The channels the window's preload talks to follow.
const service = createService(() => {
  applyNetwork()
  applyQuickShortcut()
})

ipcMain.handle('operazione', (_event, name: OperationName, body: Body) => {
  if (!Object.hasOwn(service, name)) throw new Error(computerTexts().errors.unknownOperation)
  return service[name](body || {}, { remoto: false })
})

ipcMain.handle('remote:info', () => remoteInfo())

// Window only: downloading models and installing libraries does not go through the network.
ipcMain.handle('preparazione', (_event, name: string, value?: unknown, second?: unknown) => {
  if (!Object.hasOwn(SETUP, name)) throw new Error(computerTexts().errors.unknownOperation)
  return (SETUP[name as keyof SetupApi] as (value: unknown, second: unknown) => unknown)(value, second)
})

// Window only, as above: nobody on the network must be able to ask for a file.
ipcMain.handle('file:guarda', (event, text: string, already: AlreadyAttached, model: string, conversationId: string) =>
  inspectPaths(BrowserWindow.fromWebContents(event.sender), text, already, model, String(conversationId ?? ''))
)

// Window only: Piper is a program this computer downloads and runs.
handleVoice()

// Window only: adding a program is choosing a command this computer runs.
handleMcp()

subscribe((payload) => {
  followWriting(payload)
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('chat:event', payload)
  forwardToQuick(payload)
})

registerOriginals()
registerQuickIpc()
registerTalkIpc(() => mainWindow)
ipcMain.on('quick:open', (_event, chatId: unknown) => {
  hideQuick()
  if (boundedText(chatId, 80) && getConversation(chatId as string)) sendCommand(`apri:${chatId}`)
})

/**
 * Starts an answer, or tells the sender the computer is busy.
 *
 * @param event - the message from the page
 * @param request - the message to answer
 * @param tools - whether external programs may be used: only where the yes can be given
 */
function startFrom(event: IpcMainEvent, request: ChatStart, tools: boolean): void {
  if (replyInProgress()) {
    event.sender.send('chat:event', {
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: busyMessage(),
      occupato: true
    })
    return
  }
  void startChat(publish, request, { tools })
}

// Only a message sent from the main window gets the external tools: the yes is given there.
ipcMain.on('chat:start', (event, request: ChatStart) => {
  if (!replyInProgress()) noteWindowReply(request.conversationId, Date.now())
  startFrom(event, request, true)
})

// The small window has no card to answer: no tools, and no notification for its answers.
ipcMain.on('quick:start', (event, request: ChatStart) => startFrom(event, request, false))

ipcMain.on('appearance:less-motion', (_event, on: unknown) => followLessMotion(on))
ipcMain.on('chat:stop', () => {
  stopChat()
})

ipcMain.handle('dialog:exportPdf', (event, defaultName: unknown, content: unknown) =>
  exportChatPdf(BrowserWindow.fromWebContents(event.sender), defaultName, content)
)

ipcMain.handle('dialog:exportDocx', (event, defaultName: unknown, content: unknown) =>
  exportChatDocx(BrowserWindow.fromWebContents(event.sender), defaultName, content)
)

ipcMain.handle('share:chat', (event, defaultName: unknown, content: unknown) =>
  shareChat(BrowserWindow.fromWebContents(event.sender), defaultName, content)
)

ipcMain.handle('dialog:export', async (event, defaultName: string, content: string) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: computerTexts().computer.save.reply,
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
  const name =
    String(defaultName || 'lume-archivio')
      .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
      .trim()
      .slice(0, 80) || 'lume-archivio'
  const options = {
    title: computerTexts().computer.save.copy,
    defaultPath: name.endsWith('.json') ? name : `${name}.json`,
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
  const texts = computerTexts().computer.save
  const options = {
    title: texts.pythonTitle,
    message: texts.pythonMessage(defaultPython()),
    properties: ['openFile', 'showHiddenFiles'] as ('openFile' | 'showHiddenFiles')[],
    defaultPath: getSettings().pythonPath
  }
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (result.canceled || !result.filePaths[0]) return null
  return result.filePaths[0]
})

ipcMain.handle('dialog:copyFolder', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: computerTexts().computer.save.copyFolderTitle,
    properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[],
    defaultPath: getSettings().autoCopyFolder || app.getPath('documents')
  }
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (result.canceled || !result.filePaths[0]) return null
  return result.filePaths[0]
})
ipcMain.handle('dialog:watchedFolder', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: computerTexts().computer.save.watchedFolderTitle,
    properties: ['openDirectory'] as 'openDirectory'[],
    defaultPath: app.getPath('documents')
  }
  const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (result.canceled || !result.filePaths[0]) return null
  return result.filePaths[0]
})
ipcMain.handle('copy:status', () => autoCopyStatus())

ipcMain.handle('calendario:firma', () => hasAdHocSignature())
// A fixed address: the page cannot choose what opens.
ipcMain.handle('calendario:privacy', () =>
  shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Calendars')
)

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
  const fallback = computerTexts().computer.save.replyFile
  const clean = (name || fallback)
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
    .slice(0, 60)
  return `${clean || fallback}.md`
}
