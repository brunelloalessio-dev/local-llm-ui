// The small window that opens with a shortcut, over any app: one line to ask, the answer below.
import { BrowserWindow, app, globalShortcut, screen } from 'electron'
import { join } from 'node:path'

/** Width of the window and the height of the line alone, in pixels. */
const WIDTH = 680
const LINE_HEIGHT = 88
/** The tallest it grows to hold an answer. */
const MAX_HEIGHT = 480

/** The shortcut: ⌥Space on the Mac, Ctrl+Alt+Space elsewhere (Alt+Space is the window menu there). */
const SHORTCUT = process.platform === 'darwin' ? 'Alt+Space' : 'CommandOrControl+Alt+Space'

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
  if (quick && !quick.isDestroyed() && quick.isVisible()) quick.webContents.send('chat:event', payload)
}

/** Registers the global shortcut. It is left alone if another app already owns it. */
export function registerQuickShortcut(): void {
  globalShortcut.register(SHORTCUT, toggleQuick)
  app.on('will-quit', () => globalShortcut.unregisterAll())
}
