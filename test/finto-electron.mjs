// Quello che serve di Electron, con tutti i percorsi in una cartella temporanea:
// i test non vedono mai i dati veri.
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const radice = mkdtempSync(join(tmpdir(), 'lume-test-'))
const percorsi = new Map()
process.resourcesPath ??= join(radice, 'resources')

export const app = {
  isPackaged: false,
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

// Cifratura finta ma reversibile, per provare che la chiave non resti in chiaro.
export const safeStorage = {
  isEncryptionAvailable: () => true,
  encryptString: (testo) => Buffer.from(`cifrato:${Buffer.from(testo).toString('base64')}`),
  decryptString: (dati) => {
    const testo = Buffer.from(dati).toString()
    if (!testo.startsWith('cifrato:')) throw new Error('Non si decifra')
    return Buffer.from(testo.slice(8), 'base64').toString()
  }
}
