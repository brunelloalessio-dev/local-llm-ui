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

export function filePath(): string {
  return join(app.getPath('userData'), 'dati.json')
}

const COPIE_TENUTE = 7
const NOME_COPIA = /^dati-\d{4}-\d{2}-\d{2}\.json$/
let ultimaCopia = ''

export function cartellaCopie(): string {
  return join(app.getPath('userData'), 'backup')
}

export function giorno(quando = new Date()): string {
  const due = (n: number) => String(n).padStart(2, '0')
  return `${quando.getFullYear()}-${due(quando.getMonth() + 1)}-${due(quando.getDate())}`
}

export function copie(): string[] {
  try {
    return readdirSync(cartellaCopie()).filter((nome) => NOME_COPIA.test(nome)).sort()
  } catch {
    return []
  }
}

/** Una copia al giorno di dati.json, com'era prima delle modifiche di oggi. Restano le ultime sette. */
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

/** La copia leggibile più recente, se dati.json si è rovinato. */
export function ultimaCopiaBuona(): PersistedState | null {
  for (const nome of copie().reverse()) {
    const letta = leggi(join(cartellaCopie(), nome))
    if (letta) return letta
  }
  return null
}

/** Chiave salvata che questa copia non riesce ad aprire: si conserva com'è. */
let chiaveIlleggibile = ''

function decifra(cifrata: unknown): string {
  if (typeof cifrata !== 'string' || !cifrata) return ''
  try {
    return safeStorage.decryptString(Buffer.from(cifrata, 'base64'))
  } catch {
    chiaveIlleggibile = cifrata
    return ''
  }
}

/** La chiave del server non resta in chiaro in dati.json: la cifra il Portachiavi. */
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

export function persist(): void {
  copiaDelGiorno()
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const target = filePath()
  const tmp = target + '.tmp'
  writeFileSync(tmp, JSON.stringify(perIlDisco(), null, 2), 'utf8')
  sostituisci(tmp, target)
}

/** Su Windows un antivirus può tenere aperto il file per un attimo: si riprova. */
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

export function leggi(percorso: string): PersistedState | null {
  try {
    const parsed = JSON.parse(readFileSync(percorso, 'utf8')) as Partial<PersistedState>
    const salvate = parsed.settings as (Settings & { apiKeyCifrata?: string }) | undefined
    return {
      settings: clampSettings({ ...salvate, apiKey: salvate?.apiKey || decifra(salvate?.apiKeyCifrata) }),
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      activeId: parsed.activeId ?? null,
      // Il campo che manca resta mancante: è il segno che il passaggio dal digest è da fare.
      automazioni: parsed.automazioni === undefined ? undefined : normalizzaAutomazioni(parsed.automazioni),
      digest: parsed.digest,
      ...(parsed.daScegliere === true ? { daScegliere: true } : {})
    }
  } catch {
    return null
  }
}
