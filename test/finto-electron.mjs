// Not a test file: the part of Electron the sources need, with every path in a temporary folder.
// ! The tests never see the real data.
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The temporary folder that holds everything the fake Electron writes. */
export const radice = mkdtempSync(join(tmpdir(), 'lume-test-'))
const percorsi = new Map()
process.resourcesPath ??= join(radice, 'resources')

export const app = {
  isPackaged: false,
  /**
   * Like Electron's `app.getPath`, but each name is a folder inside `radice`, created when first asked.
   *
   * @param {string} nome Name of the path, such as `userData`.
   * @returns {string}
   */
  getPath(nome) {
    if (!percorsi.has(nome)) {
      const cartella = join(radice, nome)
      mkdirSync(cartella, { recursive: true })
      percorsi.set(nome, cartella)
    }
    return percorsi.get(nome)
  },
  setPath(nome, valore) {
    percorsi.set(nome, valore)
  },
  getAppPath: () => process.cwd(),
  getVersion: () => '0.0.0'
}

export const shell = { openPath: async () => '', openExternal: async () => {} }
export const net = { fetch: (...argomenti) => fetch(...argomenti) }
export const dialog = {}
export const BrowserWindow = {}
export const powerMonitor = { on: () => {} }
export const powerSaveBlocker = { start: () => 1, stop: () => {} }

// Fake but reversible encryption, to check that the key is not left in clear text.
export const safeStorage = {
  isEncryptionAvailable: () => true,
  encryptString: (testo) => Buffer.from(`cifrato:${Buffer.from(testo).toString('base64')}`),
  decryptString: (dati) => {
    const testo = Buffer.from(dati).toString()
    if (!testo.startsWith('cifrato:')) throw new Error('Non si decifra')
    return Buffer.from(testo.slice(8), 'base64').toString()
  }
}
