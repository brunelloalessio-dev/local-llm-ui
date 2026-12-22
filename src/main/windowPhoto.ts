// «Photograph a window»: the windows open on the computer, and one picture of the one the person picks.
// ! Only the window reaches this (IPC), never `operations.ts`: another device must not see this screen, and the
// ! model has no tool for it. One picture for each click: nothing is watched and nothing is kept on the disk.
import { BrowserWindow, desktopCapturer, ipcMain, shell, systemPreferences } from 'electron'
import { WINDOW_PHOTO_SIDE, WINDOW_THUMBNAIL } from '../shared/limits'
import { isText } from '../shared/validate'
import { photographable, type WindowList } from '../shared/windowPhoto'

/** The windows of the last list: only one of these can be photographed. */
let shown = new Set<string>()

/** @returns whether macOS keeps the other windows from Fioca; elsewhere there is no such permission */
const denied = (): boolean =>
  process.platform === 'darwin' && systemPreferences.getMediaAccessStatus('screen') !== 'granted'

/**
 * The windows to choose from, each with a small picture.
 * The first time, on the Mac, asking for them is what makes macOS ask the person for the permission.
 *
 * @returns the windows, or why there are none
 */
async function listWindows(): Promise<WindowList> {
  shown = new Set()
  try {
    const sources = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: WINDOW_THUMBNAIL })
    if (denied()) return { status: 'denied' }
    const own = BrowserWindow.getAllWindows().map((window) => window.getMediaSourceId())
    const windows = photographable(
      sources.map((source) => ({ source, id: source.id, name: source.name, empty: source.thumbnail.isEmpty() })),
      own
    ).map(({ source, id, name }) => ({ id, name: name.trim(), thumbnail: source.thumbnail.toDataURL() }))
    shown = new Set(windows.map((window) => window.id))
    return { status: 'ok', windows }
  } catch {
    return { status: denied() ? 'denied' : 'failed' }
  }
}

/**
 * Takes the picture of one window.
 *
 * @param id - a window of the last list
 * @returns the JPEG, or null when it is not one of those or it has been closed meanwhile
 */
async function photographWindow(id: unknown): Promise<Uint8Array | null> {
  if (!isText(id) || !shown.has(id)) return null
  try {
    const size = { width: WINDOW_PHOTO_SIDE, height: WINDOW_PHOTO_SIDE }
    const sources = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: size })
    const picture = sources.find((source) => source.id === id)?.thumbnail
    return picture && !picture.isEmpty() ? new Uint8Array(picture.toJPEG(90)) : null
  } catch {
    return null
  }
}

ipcMain.handle('window-photo:list', () => listWindows())
ipcMain.handle('window-photo:take', (_event, id: unknown) => photographWindow(id))
// A fixed address: the page cannot choose what opens.
ipcMain.handle('window-photo:settings', () =>
  shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture')
)
