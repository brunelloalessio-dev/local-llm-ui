// The sound of the computer for a meeting: what the people on a call say comes from the speakers, not
// the microphone. The window asks for it once, right before recording; nothing else may ask.
// ! Only the window reaches this (IPC); it is not in `operations.ts`. The screen's picture is never kept:
// ! the page stops the video track at once and keeps the sound, which stays in the page as the microphone does.
import { release } from 'node:os'
import { app, BrowserWindow, desktopCapturer, ipcMain, session, systemPreferences, type WebFrameMain } from 'electron'
import type { ComputerAudioStatus } from '../shared/types'

/** How long a request from the window stays valid: enough for the page to ask the system. */
const ARMED_MS = 10_000

/** Until when the next capture request of the window may have the screen's sound. */
let armedUntil = 0

// * On the Mac the system's sound comes through ScreenCaptureKit only with these Chromium features
// * (macOS 13 or newer); a name Chromium does not know is ignored. Before `ready`, or they do not count.
if (process.platform === 'darwin')
  app.commandLine.appendSwitch('enable-features', 'MacLoopbackAudioForScreenShare,MacSckSystemAudioLoopbackOverride')

/**
 * Whether this computer can give its sound, and arms the next capture request if so.
 *
 * @returns `ok`, `denied` when macOS refused the permission, `unsupported` on an older Mac or elsewhere
 */
function armComputerAudio(): ComputerAudioStatus {
  if (process.platform === 'darwin') {
    // macOS 13 is Darwin 22.
    if (Number(release().split('.')[0]) < 22) return 'unsupported'
    const access = systemPreferences.getMediaAccessStatus('screen')
    if (access === 'denied' || access === 'restricted') return 'denied'
  } else if (process.platform !== 'win32') return 'unsupported'
  armedUntil = Date.now() + ARMED_MS
  return 'ok'
}

ipcMain.handle('meeting:computer-audio', () => armComputerAudio())

/**
 * Whether a capture request comes from the page of one of Fioca's windows, not from anything else it shows.
 *
 * @param frame - the frame that asked
 * @returns true for the main frame of a window
 */
function fromWindow(frame: WebFrameMain | null): boolean {
  return BrowserWindow.getAllWindows().some(
    (window) =>
      window.webContents.mainFrame.processId === frame?.processId &&
      window.webContents.mainFrame.routingId === frame?.routingId
  )
}

void app.whenReady().then(() => {
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    // Without the window's request just before, nothing: no page may capture the screen by itself.
    if (Date.now() > armedUntil || !fromWindow(request.frame)) return callback({})
    armedUntil = 0
    desktopCapturer
      .getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } })
      .then(([screen]) => callback(screen ? { video: screen, audio: 'loopback' } : {}))
      .catch(() => callback({}))
  })
})
