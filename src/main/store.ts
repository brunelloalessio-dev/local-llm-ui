// The public door of the storage: the rest of the app and the tests import from here.

import { app } from 'electron'
import { existsSync, renameSync } from 'fs'
import { join } from 'path'
import { isTestCopy } from './paths'
import type { PersistedState, Settings } from '../shared/types'
import { defaultSettings, datiNuovi } from './storage/settings'
import { data, setData } from './storage/state'
import { filePath, copie, copiaDelGiorno, ultimaCopiaBuona, persist, leggi } from './storage/disk'
import { sistemaAutomazioni } from './storage/automations'
import { allineaQuaderni } from './storage/preferences'
import { sistemaArchivio } from './storage/archive'

export { eliminaAutomazione, getAutomazioni, salvaAutomazione, segnaEsito } from './storage/automations'
export { esportaArchivio, importaArchivio } from './storage/archive'
export {
  createConversation,
  decidiMemoria,
  deleteConversation,
  fissaConversazione,
  getConversation,
  renameConversation,
  rewindLastTurn,
  ripristinaConversazione,
  saveConversation,
  setActive,
  sortedConversations
} from './storage/conversations'
export { allineaQuaderni, fileQuaderno, updateSettings } from './storage/preferences'
export { defaultSettings } from './storage/settings'

/**
 * Loads chats and settings from disk into memory, once at startup.
 * With no data file it imports the old app's data or starts fresh; with a broken one it
 * sets it aside and falls back to the last good backup.
 *
 * @returns the state now in use
 */
export function loadStore(): PersistedState {
  const target = filePath()
  if (!existsSync(target)) {
    const precedente = join(app.getPath('appData'), 'Grok Locale', 'dati.json')
    const daPrima = !isTestCopy() && existsSync(precedente)
    const importato = daPrima ? leggi(precedente) : null
    // With the old app or some backups next to it, Fioca was already here even without dati.json.
    const daZero = !daPrima && copie().length === 0
    setData(importato ?? (daZero ? datiNuovi() : { settings: defaultSettings(), conversations: [], activeId: null }))
    allineaQuaderni()
    sistemaArchivio()
    sistemaAutomazioni()
    persist()
    return data
  }
  const letto = leggi(target)
  if (letto) {
    copiaDelGiorno()
    setData(letto)
    const note = allineaQuaderni()
    const automazioni = sistemaAutomazioni()
    // ! Clean up before deciding whether to save: inside the `||` a changed note would skip it.
    const archivio = sistemaArchivio()
    if (note || archivio || automazioni) persist()
  } else {
    const broken = target.replace(/\.json$/, `.corrotto-${Date.now()}.json`)
    try {
      renameSync(target, broken)
    } catch {
      /* if it cannot be renamed, a clean state overwrites it anyway */
    }
    setData(ultimaCopiaBuona() ?? { settings: defaultSettings(), conversations: [], activeId: null })
    allineaQuaderni()
    sistemaAutomazioni()
    persist()
  }
  return data
}

/**
 * The whole state held in memory.
 *
 * @returns the live object, not a copy
 */
export function getState(): PersistedState {
  return data
}

/**
 * Whether to ask the first-run questions: only on data created just now, and only while
 * there is nothing to lose.
 *
 * @returns true while the questions are still unanswered
 */
export function primaVolta(): boolean {
  // A chat written meanwhile from the phone: the starting choices stay, and we stop asking.
  if (data.daScegliere && data.conversations.some((chat) => chat.messages.length > 0)) sceltaFatta()
  return data.daScegliere === true
}

/** Records that the first-run questions are answered. */
export function sceltaFatta(): void {
  if (!data.daScegliere) return
  delete data.daScegliere
  persist()
}

/**
 * The current settings.
 *
 * @returns the live settings object
 */
export function getSettings(): Settings {
  return data.settings
}
