import { app, safeStorage } from 'electron'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { join } from 'path'
import { normalizzaAutomazioni } from '../../shared/automazioni'
import type { PersistedState, Settings } from '../../shared/types'
import { clampSettings } from './settings'
import { data } from './state'

/**
 * The data file.
 *
 * @returns the full path of dati.json
 */
export function filePath(): string {
  return join(app.getPath('userData'), 'dati.json')
}

/** How many daily copies are kept, their file name, and the last one already taken. */
const COPIE_TENUTE = 7
const NOME_COPIA = /^dati-\d{4}-\d{2}-\d{2}\.json$/
let ultimaCopia = ''

/**
 * The backups folder.
 *
 * @returns its full path
 */
export function cartellaCopie(): string {
  return join(app.getPath('userData'), 'backup')
}

/**
 * A date in local time, as used in file names.
 *
 * @param quando - the moment, now by default
 * @returns `YYYY-MM-DD`
 */
export function giorno(quando = new Date()): string {
  /** Two digits, zero padded. */
  const due = (n: number) => String(n).padStart(2, '0')
  return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`
}

/**
 * The daily copies available.
 *
 * @returns their file names, oldest first; empty if the folder cannot be read
 */
export function copie(): string[] {
  try {
    return readdirSync(cartellaCopie()).filter((nome) => NOME_COPIA.test(nome)).sort()
  } catch {
    return []
  }
}

/**
 * One copy of dati.json a day, as it was before today's changes. The last seven are kept.
 * A failure is only logged: it must not stop the save.
 */
export function copiaDelGiorno(): void {
  const oggi = `${filePath()}:${giorno()}`
  if (ultimaCopia === oggi) return
  try {
    if (!existsSync(filePath())) return
    const destinazione = join(cartellaCopie(), `dati-${giorno()}.json`)
    if (!existsSync(destinazione)) {
      mkdirSync(cartellaCopie(), { recursive: true })
      copyFileSync(filePath(), destinazione)
      for (const vecchia of copie().slice(0, -COPIE_TENUTE)) unlinkSync(join(cartellaCopie(), vecchia))
    }
    ultimaCopia = oggi
  } catch (error) {
    console.error('Copia del giorno non riuscita:', error instanceof Error ? error.message : error)
  }
}

/**
 * The most recent readable copy, for when dati.json is damaged.
 *
 * @returns its content, or null if no copy can be read
 */
export function ultimaCopiaBuona(): PersistedState | null {
  for (const nome of copie().reverse()) {
    const letta = leggi(join(cartellaCopie(), nome))
    if (letta) return letta
  }
  return null
}

/** A saved key this installation cannot decrypt: it is kept as it is. */
let chiaveIlleggibile = ''

/**
 * Decrypts the stored API key.
 *
 * @param cifrata - base64 of the encrypted key
 * @returns the key, or empty if missing or unreadable
 */
function decifra(cifrata: unknown): string {
  if (typeof cifrata !== 'string' || !cifrata) return ''
  try {
    return safeStorage.decryptString(Buffer.from(cifrata, 'base64'))
  } catch {
    chiaveIlleggibile = cifrata
    return ''
  }
}

/**
 * The state as written to disk.
 * ! The server key is not left in clear text in dati.json: the system keychain encrypts it,
 * ! whenever encryption is available.
 *
 * @returns the object to serialise
 */
function perIlDisco(): unknown {
  const { apiKey } = data.settings
  if (apiKey) {
    chiaveIlleggibile = ''
    if (!safeStorage.isEncryptionAvailable()) return data
    const apiKeyCifrata = safeStorage.encryptString(apiKey).toString('base64')
    return { ...data, settings: { ...data.settings, apiKey: '', apiKeyCifrata } }
  }
  if (!chiaveIlleggibile) return data
  return { ...data, settings: { ...data.settings, apiKeyCifrata: chiaveIlleggibile } }
}

/** Writes the state to disk through a temporary file, so a crash cannot leave it half written. */
export function persist(): void {
  copiaDelGiorno()
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const target = filePath()
  const tmp = target + '.tmp'
  writeFileSync(tmp, JSON.stringify(perIlDisco(), null, 2), 'utf8')
  sostituisci(tmp, target)
}

/**
 * Renames a file over another. On Windows an antivirus may hold the file open for a moment,
 * so it retries.
 *
 * @param da - the temporary file
 * @param a - the destination
 * @throws if it still fails
 */
function sostituisci(da: string, a: string): void {
  for (let giro = 1; ; giro += 1) {
    try {
      renameSync(da, a)
      return
    } catch (error) {
      const codice = (error as NodeJS.ErrnoException).code || ''
      if (process.platform !== 'win32' || giro >= 6 || !['EPERM', 'EACCES', 'EBUSY'].includes(codice)) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * giro)
    }
  }
}

/**
 * Reads a data file, correcting out-of-range settings.
 *
 * @param percorso - dati.json or one of its copies
 * @returns the state, or null if it cannot be read or parsed
 */
export function leggi(percorso: string): PersistedState | null {
  try {
    const parsed = JSON.parse(readFileSync(percorso, 'utf8')) as Partial<PersistedState>
    const salvate = parsed.settings as (Settings & { apiKeyCifrata?: string }) | undefined
    return {
      settings: clampSettings({ ...salvate, apiKey: salvate?.apiKey || decifra(salvate?.apiKeyCifrata) }),
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      activeId: parsed.activeId ?? null,
      // ! A missing field stays missing: it marks that the move from the digest is still to do.
      automazioni: parsed.automazioni === undefined ? undefined : normalizzaAutomazioni(parsed.automazioni),
      digest: parsed.digest,
      ...(parsed.daScegliere === true ? { daScegliere: true } : {})
    }
  } catch {
    return null
  }
}
