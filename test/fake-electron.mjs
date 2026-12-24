// Not a test file: the part of Electron the sources need, with every path in a temporary folder.
// ! The tests never see the real data.
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The temporary folder that holds everything the fake Electron writes. */
export const root = mkdtempSync(join(tmpdir(), 'lume-test-'))
const paths = new Map()
process.resourcesPath ??= join(root, 'resources')

export const app = {
  isPackaged: false,
  /**
   * Like Electron's `app.getPath`, but each name is a folder inside `root`, created when first asked.
   *
   * @param {string} name Name of the path, such as `userData`.
   * @returns {string}
   */
  getPath(name) {
    if (!paths.has(name)) {
      const folder = join(root, name)
      mkdirSync(folder, { recursive: true })
      paths.set(name, folder)
    }
    return paths.get(name)
  },
  setPath(name, value) {
    paths.set(name, value)
  },
  getAppPath: () => process.cwd(),
  getVersion: () => '0.0.0',
  // The computer of the tests is Italian, whatever the machine that runs them.
  getLocale: () => 'it',
  getPreferredSystemLanguages: () => ['it-IT']
}

/** No picture can be opened here: the tests of the photos pass their own reader. */
export const nativeImage = { createFromBuffer: () => ({ isEmpty: () => true }) }

export const shell = { openPath: async () => '', openExternal: async () => {} }
export const net = { fetch: (...args) => fetch(...args) }
export const dialog = {}
export const clipboard = {
  text: '',
  writeText(t) {
    this.text = t
  },
  readText() {
    return this.text
  },
  clear() {
    this.text = ''
  }
}
export const ipcMain = { handle: () => {}, on: () => {} }
export const BrowserWindow = {}
export const powerMonitor = { on: () => {} }
export const powerSaveBlocker = { start: () => 1, stop: () => {} }

// Fake but reversible encryption, to check that the key is not left in clear text.
export const safeStorage = {
  isEncryptionAvailable: () => true,
  encryptString: (text) => Buffer.from(`cifrato:${Buffer.from(text).toString('base64')}`),
  decryptString: (data) => {
    const text = Buffer.from(data).toString()
    if (!text.startsWith('cifrato:')) throw new Error('Non si decifra')
    return Buffer.from(text.slice(8), 'base64').toString()
  }
}

/** No notifications in the tests, unless one says they are supported: then the texts shown are kept in `shown`. */
export class Notification {
  static shown = []
  static isSupported = () => false
  constructor({ body }) {
    this.body = body
  }
  on() {
    return this
  }
  show() {
    Notification.shown.push(this.body)
  }
}

/** Sessions: only named, never used without a window. */
export const session = { fromPartition: () => ({ webRequest: { onBeforeRequest() {} } }) }
