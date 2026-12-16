// Checks the first start. The «forever» default applies only to who installs from scratch: whoever
// already has data must find nothing different, and with no answer to the questions nothing is lost.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { app } from 'electron'
import { SETUP } from '../src/main/setup'
import { getSettings, getState, importArchive, loadStore, isFirstRun, markChosen } from '../src/main/store'
import { OPERATION_NAMES } from '../src/shared/operations'

// ! Every system folder points to a temporary one, so no real data is ever read.
const root = mkdtempSync(join(tmpdir(), 'lume-avvio-'))
for (const name of ['appData', 'home', 'documents'] as const) {
  mkdirSync(join(root, name))
  app.setPath(name, join(root, name))
}
delete process.env.LUME_DATI
after(() => rmSync(root, { recursive: true, force: true }))

/** A separate data folder for each case, with inside what one wants to find. */
function dataFolder(data?: object | string): string {
  const folder = mkdtempSync(join(root, 'dati-'))
  app.setPath('userData', folder)
  if (data) writeFileSync(join(folder, 'dati.json'), typeof data === 'string' ? data : JSON.stringify(data))
  return folder
}

/** Writes a daily backup in a data folder. */
function writeBackup(folder: string, data: object): void {
  mkdirSync(join(folder, 'backup'))
  writeFileSync(join(folder, 'backup', 'dati-2026-01-01.json'), JSON.stringify(data))
}

/** The saved file. */
const onDisk = () => JSON.parse(readFileSync(join(app.getPath('userData'), 'dati.json'), 'utf8'))
/** Ids of the chats left. */
const remaining = () => getState().conversations.map((chat) => chat.id)

/** A saved chat last used `daysAgo` days ago. */
function chat(id: string, daysAgo: number) {
  const when = Date.now() - daysAgo * 86_400_000
  return {
    id,
    title: id,
    mode: 'chat',
    model: 'm',
    webSearch: false,
    createdAt: when,
    updatedAt: when,
    messages: [{ id: `${id}-1`, role: 'user', content: 'ciao' }],
    transcript: []
  }
}

const TWO_CHATS = { conversations: [chat('vecchia', 40), chat('recente', 2)], activeId: 'recente' }

test('who installs from scratch has the home network open, chats forever and the questions', () => {
  dataFolder()
  loadStore()
  const { retentionDays, soloMac, richiediCodice } = getSettings()
  assert.deepEqual(
    { retentionDays, soloMac, richiediCodice },
    { retentionDays: 0, soloMac: false, richiediCodice: false }
  )
  assert.equal(isFirstRun(), true)
  assert.equal(onDisk().settings.retentionDays, 0)
})

test('closed without answering, the marked choices hold and it asks again on reopening', () => {
  loadStore()
  assert.equal(isFirstRun(), true)
  assert.equal(getSettings().retentionDays, 0)
  markChosen()
  loadStore()
  assert.equal(isFirstRun(), false)
  assert.equal('daScegliere' in onDisk(), false)
  assert.equal(getSettings().retentionDays, 0)
})

test('if something was written meanwhile it no longer asks, and deletes nothing', () => {
  dataFolder({
    settings: { retentionDays: 0 },
    conversations: [chat('vecchia', 400)],
    activeId: null,
    daScegliere: true
  })
  loadStore()
  assert.deepEqual(remaining(), ['vecchia'])
  assert.equal(isFirstRun(), false)
  assert.equal('daScegliere' in onDisk(), false)
})

test('who already has Lume without the number of days stays at 30, with no questions', () => {
  dataFolder({ settings: {}, ...TWO_CHATS })
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(isFirstRun(), false)
  // The expired one was never warned about: it stays three more days.
  assert.deepEqual(remaining(), ['recente', 'vecchia'])
  assert.equal(onDisk().settings.retentionDays, 30)
})

test('having written nothing yet is not enough to be a first time', () => {
  dataFolder({ conversations: [], activeId: null })
  loadStore()
  assert.equal(isFirstRun(), false)
  assert.equal(getSettings().retentionDays, 30)
})

test('who already chose keeps their settings', () => {
  dataFolder({ settings: { retentionDays: 90, soloMac: true, richiediCodice: true }, ...TWO_CHATS })
  loadStore()
  const { retentionDays, soloMac, richiediCodice } = getSettings()
  assert.deepEqual(
    { retentionDays, soloMac, richiediCodice },
    { retentionDays: 90, soloMac: true, richiediCodice: true }
  )
  assert.equal(isFirstRun(), false)
  assert.equal(remaining().length, 2)
})

test('the import from the old app stays at 30 days, with no questions', () => {
  const oldApp = join(root, 'appData', 'Grok Locale')
  mkdirSync(oldApp)
  writeFileSync(join(oldApp, 'dati.json'), JSON.stringify({ settings: {}, ...TWO_CHATS }))
  dataFolder()
  // The old app is imported only by the installed app.
  Object.assign(app, { isPackaged: true })
  try {
    loadStore()
    assert.equal(getSettings().retentionDays, 30)
    assert.equal(isFirstRun(), false)
    // The expired one was never warned about: it stays three more days.
    assert.deepEqual(remaining(), ['recente', 'vecchia'])
    // Even if the earlier file cannot be read: Lume was already there.
    writeFileSync(join(oldApp, 'dati.json'), '{ rotto')
    dataFolder()
    loadStore()
    assert.equal(getSettings().retentionDays, 30)
    assert.equal(isFirstRun(), false)
  } finally {
    Object.assign(app, { isPackaged: false })
    rmSync(oldApp, { recursive: true })
  }
})

test('restored from the copy of the day, it stays at 30 days', () => {
  const folder = dataFolder('{ rotto')
  writeBackup(folder, { settings: {}, ...TWO_CHATS })
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(isFirstRun(), false)
  assert.equal(remaining().length, 2)
})

test('a broken or missing dati.json does not become a first time', () => {
  dataFolder('{ rotto')
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(isFirstRun(), false)
  writeBackup(dataFolder(), TWO_CHATS)
  loadStore()
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(isFirstRun(), false)
})

test('«Rimetti una copia» does not change the days: with 30 the old ones do not come back, with «per sempre» they do', () => {
  const file = { lume: 1, conversations: TWO_CHATS.conversations }
  dataFolder({ settings: {}, conversations: [], activeId: null })
  loadStore()
  assert.deepEqual(importArchive(file), { ok: true, scartate: 0, scadute: 1 })
  assert.equal(getSettings().retentionDays, 30)
  dataFolder()
  loadStore()
  assert.deepEqual(importArchive(file), { ok: true, scartate: 0, scadute: 0 })
  assert.equal(getSettings().retentionDays, 0)
})

test('the questions go only through the window, not through the network', async () => {
  dataFolder()
  loadStore()
  assert.equal(await SETUP.primaVolta(), true)
  await SETUP.sceltaFatta()
  assert.equal(await SETUP.primaVolta(), false)
  assert.deepEqual(
    OPERATION_NAMES.filter((name) => /primaVolta|sceltaFatta/.test(name)),
    []
  )
})

test('the first project of a new installation is named in the system language; the id stays', () => {
  dataFolder()
  loadStore()
  assert.deepEqual(getSettings().quaderni[0], { id: 'personale', nome: 'Personale', nota: '' })
  const before = app.getPreferredSystemLanguages
  app.getPreferredSystemLanguages = () => ['en-GB']
  try {
    dataFolder()
    loadStore()
    assert.equal(getSettings().quaderni[0].nome, 'Personal')
    assert.equal(getSettings().quadernoId, 'personale')
    // Who already has data keeps the name they have.
    dataFolder(TWO_CHATS)
    loadStore()
    assert.equal(getSettings().quaderni[0].nome, 'Personale')
  } finally {
    app.getPreferredSystemLanguages = before
  }
})
