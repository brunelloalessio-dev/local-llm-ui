// The small window that opens with a shortcut, over any app: one line to ask, the answer below.
import { BrowserWindow, clipboard, globalShortcut, ipcMain, screen } from 'electron'
import { join } from 'node:path'
import { isWindowLocked } from './lock'
import { offeredCopy } from '../shared/quickPage'
import { quickAccelerator, type QuickShortcut } from '../shared/quickShortcut'

/** Width of the window and the height of the line alone, in pixels. */
const WIDTH = 680
const LINE_HEIGHT = 88
/** The tallest it grows to hold an answer. */
const MAX_HEIGHT = 480

const onMac = process.platform === 'darwin'
/** The accelerator now registered, null when the shortcut is off or another app owns it. */
let registered: string | null = null

let quick: BrowserWindow | null = null

/** @returns the window, created hidden the first time */
function quickWindow(): BrowserWindow {
  if (quick && !quick.isDestroyed()) return quick
  const window = new BrowserWindow({
    width: WIDTH,
    height: LINE_HEIGHT,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    transparent: true,
    // The page draws its own soft shadow inside the transparent margin: the system one would add an outline.
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  window.setVisibleOnAllWorkspaces(true)
  // Clicking elsewhere puts it away, as a launcher does.
  window.on('blur', () => window.hide())
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  const base = process.env.ELECTRON_RENDERER_URL
  if (base) void window.loadURL(`${base}#rapida`)
  else void window.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'rapida' })
  quick = window
  return window
}

/** Shows the window on the screen with the cursor, empty and ready to type; hides it if already open. */
export function toggleQuick(): void {
  // ! A locked Fioca does not open the small window: it would answer behind the lock.
  if (isWindowLocked()) return
  const window = quickWindow()
  if (window.isVisible()) {
    window.hide()
    return
  }
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
  window.setBounds({
    x: Math.round(area.x + (area.width - WIDTH) / 2),
    y: Math.round(area.y + area.height * 0.2),
    width: WIDTH,
    height: LINE_HEIGHT
  })
  window.show()
  window.focus()
  // ! The page must take the keyboard itself: the window being in front is not enough.
  window.webContents.focus()
  /** Tells the quick window to clear what was typed in it. */
  const reset = () => window.webContents.send('command', 'quick-reset')
  // The first time the page may still be loading: the reset would be lost.
  if (window.webContents.isLoading()) window.webContents.once('did-finish-load', reset)
  else reset()
}

/** Puts the window away. */
export function hideQuick(): void {
  if (quick && !quick.isDestroyed()) quick.hide()
}

/**
 * Grows or shrinks the window to fit what it shows.
 *
 * @param height - what the page asks for, in pixels
 */
export function resizeQuick(height: unknown): void {
  if (!quick || quick.isDestroyed() || typeof height !== 'number' || !Number.isFinite(height)) return
  const bounds = quick.getBounds()
  quick.setBounds({ ...bounds, height: Math.round(Math.min(MAX_HEIGHT, Math.max(LINE_HEIGHT, height))) })
}

/**
 * Sends the answers being written to the window too, so it can show them.
 *
 * @param payload - a chat event
 */
export function forwardToQuick(payload: unknown): void {
  // ! Also while hidden: it hides as soon as it loses the focus, and would be left waiting for good.
  if (quick && !quick.isDestroyed()) quick.webContents.send('chat:event', payload)
}

/**
 * Registers the global shortcut chosen in the settings, dropping the one registered before.
 * It is left alone if another app already owns it.
 *
 * @param choice - the saved choice
 * @returns false when the keys are taken by another app
 */
export function registerQuickShortcut(choice: QuickShortcut): boolean {
  const accelerator = quickAccelerator(choice, onMac)
  const old = registered
  if (accelerator && accelerator !== old && !globalShortcut.register(accelerator, toggleQuick)) {
    // The new keys are taken by another app: the old ones stay as they were.
    return false
  }
  if (old && old !== accelerator) globalShortcut.unregister(old)
  registered = accelerator
  return true
}

/** The shortcut to unregister when the app quits. */
export function unregisterQuickShortcut(): void {
  globalShortcut.unregisterAll()
}

/** How password managers mark a secret on the clipboard: the Mac's way, then the two of Windows. */
const SECRET_MARKS = [
  'org.nspasteboard.ConcealedType',
  'ExcludeClipboardContentFromMonitorProcessing',
  'CanIncludeInClipboardHistory'
]

/** What the small window asks of its own window, and of the clipboard. */
export function registerQuickIpc(): void {
  ipcMain.on('quick:close', hideQuick)
  ipcMain.on('quick:size', (_event, height: unknown) => resizeQuick(height))
  // Read only for the small window, and only the moment it opens: nothing is sent without a click.
  ipcMain.handle('quick:copied', async () => {
    const marks = await Promise.all(SECRET_MARKS.map(async (mark) => clipboard.has(mark)))
    return offeredCopy(await clipboard.readText(), marks.some(Boolean))
  })
}
