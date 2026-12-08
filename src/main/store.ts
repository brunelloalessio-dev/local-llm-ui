// The public door of the storage: the rest of the app and the tests import from here.

import { app } from 'electron'
import { existsSync, renameSync } from 'fs'
import { join } from 'path'
import { inProva } from './percorsi'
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

export function loadStore(): PersistedState {
  const target = filePath()
  if (!existsSync(target)) {
    const precedente = join(app.getPath('appData'), 'Grok Locale', 'dati.json')
    const daPrima = !inProva() && existsSync(precedente)
    const importato = daPrima ? leggi(precedente) : null
    // Con la vecchia app o delle copie lì accanto Fioca c'era già, anche se dati.json non c'è.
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
    // La pulizia va fatta prima di decidere se salvare: dentro l'`||` una nota cambiata la saltava.
    const archivio = sistemaArchivio()
    if (note || archivio || automazioni) persist()
  } else {
    const broken = target.replace(/\.json$/, `.corrotto-${Date.now()}.json`)
    try {
      renameSync(target, broken)
    } catch {
      /* se non si rinomina, si sovrascrive comunque con uno stato pulito */
    }
    setData(ultimaCopiaBuona() ?? { settings: defaultSettings(), conversations: [], activeId: null })
    allineaQuaderni()
    sistemaAutomazioni()
    persist()
  }
  return data
}

export function getState(): PersistedState {
  return data
}

/** Le domande del primo avvio: solo su dati nati adesso, e finché non c'è niente da perdere. */
export function primaVolta(): boolean {
  // Una chat scritta intanto dal telefono: restano le scelte di partenza, senza più chiedere.
  if (data.daScegliere && data.conversations.some((chat) => chat.messages.length > 0)) sceltaFatta()
  return data.daScegliere === true
}

export function sceltaFatta(): void {
  if (!data.daScegliere) return
  delete data.daScegliere
  persist()
}

export function getSettings(): Settings {
  return data.settings
}
