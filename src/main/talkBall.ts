// The small ball of «Parla con Fioca» in the background: the same candle, in a window that stays above the
// others and can be dragged, while the big window is out of the way. The voice loop keeps running in the big
// window's page; this only shows what that page sends and carries two clicks back.
import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'node:path'
import { isWindowLocked } from './lock'
import { oneLine } from '../shared/validate'

/** Side of the ball window in pixels: the candle and the two small buttons under it. */
const SIZE = 148

let ball: BrowserWindow | null = null

/** @returns the ball window, created hidden the first time */
function ballWindow(): BrowserWindow {
  if (ball && !ball.isDestroyed()) return ball
  const window = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    show: false,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    fullscreenable: false,
    transparent: true,
    hasShadow: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  window.setAlwaysOnTop(true, 'floating')
  window.setVisibleOnAllWorkspaces(true)
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  const base = process.env.ELECTRON_RENDERER_URL
  if (base) void window.loadURL(`${base}#compagna`)
  else void window.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'compagna' })
  ball = window
  return window
}

/** Shows the ball in the bottom right of the screen the big window is on, unless it was already placed. */
function showBall(main: BrowserWindow): void {
  const window = ballWindow()
  if (!window.isVisible()) {
    const area = screen.getDisplayMatching(main.getBounds()).workArea
    window.setPosition(area.x + area.width - SIZE - 24, area.y + area.height - SIZE - 24)
  }
  window.showInactive()
}

/** Puts the ball away. */
export function hideBall(): void {
  if (ball && !ball.isDestroyed()) ball.hide()
}

/**
 * Wires the clicks of the big window and of the ball.
 *
 * @param mainWindow - gives the big window, or null if it is closed
 */
export function registerTalkIpc(mainWindow: () => BrowserWindow | null): void {
  // A closed or reloaded big window leaves no loop behind: the ball goes with it.
  app.on('browser-window-created', (_event, created) => {
    created.on('closed', () => setImmediate(() => !mainWindow() && hideBall()))
  })
  ipcMain.on('talk:background', () => {
    const main = mainWindow()
    // ! A locked Fioca shows nothing over other windows.
    if (!main || main.isDestroyed() || isWindowLocked()) return
    // The loop lives in the big window's page: while it is minimised it must go on at full speed.
    main.webContents.setBackgroundThrottling(false)
    showBall(main)
    main.minimize()
  })
  // What the page says about the loop, passed on as it is read: a phase word and a level.
  ipcMain.on('talk:state', (_event, phase: unknown, level: unknown) => {
    if (!ball || ball.isDestroyed() || !ball.isVisible()) return
    const word = oneLine(phase, 12)
    const value = typeof level === 'number' && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
    ball.webContents.send('talk:state', word, value)
  })
  // The page left the screen of the voice conversation: nothing left to show.
  ipcMain.on('talk:ended', () => {
    hideBall()
    const main = mainWindow()
    if (main && !main.isDestroyed()) main.webContents.setBackgroundThrottling(true)
  })
  ipcMain.on('talk:back', () => {
    hideBall()
    const main = mainWindow()
    if (!main || main.isDestroyed()) return
    if (main.isMinimized()) main.restore()
    main.show()
    main.focus()
  })
  ipcMain.on('talk:stop', () => {
    hideBall()
    const main = mainWindow()
    if (main && !main.isDestroyed()) main.webContents.send('command', 'talk-stop')
  })
}
