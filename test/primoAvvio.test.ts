// Checks the first start. The «forever» default applies only to who installs from scratch: whoever
// already has data must find nothing different, and with no answer to the questions nothing is lost.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { app } from 'electron'
import { PREPARAZIONE } from '../src/main/preparazione'
import { getSettings, getState, importaArchivio, loadStore, primaVolta, sceltaFatta } from '../src/main/store'
import { OPERATION_NAMES } from '../src/shared/operations'

// ! Every system folder points to a temporary one, so no real data is ever read.
const radice = mkdtempSync(join(tmpdir(), 'lume-avvio-'))
for (const nome of ['appData', 'home', 'documents'] as const) {
  mkdirSync(join(radice, nome))
  app.setPath(nome, join(radice, nome))
}
delete process.env.LUME_DATI
after(() => rmSync(radice, { recursive: true, force: true }))

/** A separate data folder for each case, with inside what one wants to find. */
function cartellaDati(dati?: object | string): string {
  const cartella = mkdtempSync(join(radice, 'dati-'))
  app.setPath('userData', cartella)
  if (dati) writeFileSync(join(cartella, 'dati.json'), typeof dati === 'string' ? dati : JSON.stringify(dati))
  return cartella
}

/** Writes a daily backup in a data folder. */
function copia(cartella: string, dati: object): void {
  mkdirSync(join(cartella, 'backup'))
  writeFileSync(join(cartella, 'backup', 'dati-2026-01-01.json'), JSON.stringify(dati))
}

/** The saved file. */
const suDisco = () => JSON.parse(readFileSync(join(app.getPath('userData'), 'dati.json'), 'utf8'))
/** Ids of the chats left. */
const rimaste = () => getState().conversations.map((chat) => chat.id)

/** A saved chat last used `giorniFa` days ago. */
function chat(id: string, giorniFa: number) {
  const quando = Date.now() - giorniFa * 86_400_000
  return {
    id,
    title: id,
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: quando,
    updatedAt: quando,
    messages: [{ id: `${id}-1`, role: 'user', content: 'ciao' }],
    transcript: []
  }
}

const DUE_CHAT = { conversations: [chat('vecchia', 40), chat('recente', 2)], activeId: 'recente' }

test('chi installa da zero ha la rete di casa aperta, le chat per sempre e le domande', () => {
  cartellaDati()
  loadStore()
  const { retentionDays, soloMac, richiediCodice } = getSettings()
  assert.deepEqual({ retentionDays, soloMac, richiediCodice }, { retentionDays: 0, soloMac: false, richiediCodice: false })
  assert.equal(primaVolta(), true)
  assert.equal(suDisco().settings.retentionDays, 0)
})

test('chiusa senza rispondere, valgono le scelte segnate e alla riapertura richiede', () => {
  loadStore()
  assert.equal(primaVolta(), true)
  assert.equal(getSettings().retentionDays, 0)
  sceltaFatta()
  loadStore()
  assert.equal(primaVolta(), false)
  assert.equal('daScegliere' in suDisco(), false)
  assert.equal(getSettings().retentionDays, 0)
})

test('se intanto si è scritto qualcosa non richiede più, e non cancella niente', () => {
  cartellaDati({ settings: { retentionDays: 0 }, conversations: [chat('vecchia', 400)], activeId: null, daScegliere: true })
  loadStore()
  assert.deepEqual(rimaste(), ['vecchia'])
  assert.equal(primaVolta(), false)
  assert.equal('daScegliere' in suDisco(), false)
})

test('chi ha già Lume senza il numero dei giorni resta a 30, senza domande', () => {
  cartellaDati({ settings: {}, ...DUE_CHAT })
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(primaVolta(), false)
  assert.deepEqual(rimaste(), ['recente'])
  assert.equal(suDisco().settings.retentionDays, 30)
})

test('non averci ancora scritto niente non basta per essere una prima volta', () => {
  cartellaDati({ conversations: [], activeId: null })
  loadStore()
  assert.equal(primaVolta(), false)
  assert.equal(getSettings().retentionDays, 30)
})

test('chi ha già scelto tiene le sue impostazioni', () => {
  cartellaDati({ settings: { retentionDays: 90, soloMac: true, richiediCodice: true }, ...DUE_CHAT })
  loadStore()
  const { retentionDays, soloMac, richiediCodice } = getSettings()
  assert.deepEqual({ retentionDays, soloMac, richiediCodice }, { retentionDays: 90, soloMac: true, richiediCodice: true })
  assert.equal(primaVolta(), false)
  assert.equal(rimaste().length, 2)
})

test('l’importazione dalla vecchia app resta a 30 giorni, senza domande', () => {
  const vecchiaApp = join(radice, 'appData', 'Grok Locale')
  mkdirSync(vecchiaApp)
  writeFileSync(join(vecchiaApp, 'dati.json'), JSON.stringify({ settings: {}, ...DUE_CHAT }))
  cartellaDati()
  // The old app is imported only by the installed app.
  Object.assign(app, { isPackaged: true })
  try {
    loadStore()
    assert.equal(getSettings().retentionDays, 30)
    assert.equal(primaVolta(), false)
    assert.deepEqual(rimaste(), ['recente'])
    // Even if the earlier file cannot be read: Lume was already there.
    writeFileSync(join(vecchiaApp, 'dati.json'), '{ rotto')
    cartellaDati()
    loadStore()
    assert.equal(getSettings().retentionDays, 30)
    assert.equal(primaVolta(), false)
  } finally {
    Object.assign(app, { isPackaged: false })
    rmSync(vecchiaApp, { recursive: true })
  }
})

test('rimesso dalla copia del giorno, resta a 30 giorni', () => {
  const cartella = cartellaDati('{ rotto')
  copia(cartella, { settings: {}, ...DUE_CHAT })
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(primaVolta(), false)
  assert.equal(rimaste().length, 2)
})

test('un dati.json rovinato o sparito non diventa una prima volta', () => {
  cartellaDati('{ rotto')
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(primaVolta(), false)
  copia(cartellaDati(), DUE_CHAT)
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(primaVolta(), false)
})

test('«Rimetti una copia» non cambia i giorni: con 30 le vecchie non tornano, con «per sempre» sì', () => {
  const file = { lume: 1, conversations: DUE_CHAT.conversations }
  cartellaDati({ settings: {}, conversations: [], activeId: null })
  loadStore()
  assert.deepEqual(importaArchivio(file), { ok: true, scartate: 0, scadute: 1 })
  assert.equal(getSettings().retentionDays, 30)
  cartellaDati()
  loadStore()
  assert.deepEqual(importaArchivio(file), { ok: true, scartate: 0, scadute: 0 })
  assert.equal(getSettings().retentionDays, 0)
})

test('le domande passano solo dalla finestra, non dalla rete', async () => {
  cartellaDati()
  loadStore()
  assert.equal(await PREPARAZIONE.primaVolta(), true)
  await PREPARAZIONE.sceltaFatta()
  assert.equal(await PREPARAZIONE.primaVolta(), false)
  assert.deepEqual(OPERATION_NAMES.filter((nome) => /primaVolta|sceltaFatta/.test(nome)), [])
})
