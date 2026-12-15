// Starts from data files written by old versions of Fioca and checks that an update keeps everything:
// the chats with their messages, the settings, the morning digest moved into the automations.
// ! The files in test/fixtures/old-data are the shape on disk at the time: never update them to today's shape.
import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { createConversation, getSettings, getState, loadStore, renameConversation } from '../src/main/store'
import { getAutomations } from '../src/main/storage/automations'

/** Path of the data file, inside the temporary data. */
const dataFile = () => join(app.getPath('userData'), 'dati.json')

/**
 * Puts an old data file where Fioca looks for its data, with every chat touched in the last hours,
 * so the 30 days kept by old data do not send them to the bin.
 *
 * @param name - a file in test/fixtures/old-data
 * @returns the parsed file, as it was put on disk
 */
function placeOld(name: string): { conversations: { id: string; title: string }[] } {
  const old = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'old-data', name), 'utf8'))
  old.conversations.forEach((chat: { createdAt: number; updatedAt: number }, place: number) => {
    chat.createdAt = Date.now() - (place + 1) * 3_600_000
    chat.updatedAt = chat.createdAt
  })
  // Each old file stands for a different computer: nothing left by the one before.
  for (const folder of ['backup', 'quaderni'])
    rmSync(join(app.getPath('userData'), folder), { recursive: true, force: true })
  writeFileSync(dataFile(), JSON.stringify(old))
  return old
}

test('the data of the first version opens with every chat and message', () => {
  const old = placeOld('first-version.json')
  const state = loadStore()
  assert.deepEqual(
    state.conversations.map((chat) => chat.title),
    old.conversations.map((chat) => chat.title)
  )
  const lighthouse = state.conversations.find((chat) => chat.id === 'c-lighthouse')
  assert.equal(lighthouse?.messages.length, 2)
  assert.equal(lighthouse?.messages[1].traces?.[0].name, 'web_search')
  assert.equal(lighthouse?.transcript.length, 4)
  assert.equal(state.activeId, 'c-lighthouse')
  // The old settings stay, the new ones take their starting value.
  const settings = getSettings()
  assert.equal(settings.numCtx, 32768)
  assert.equal(settings.defaultModel, 'gemma4:26b-a4b-it-qat')
  assert.equal(settings.retentionDays, 30)
  assert.equal(settings.calendarOn, false)
  // * Someone updating is not someone installing: no first-start questions.
  assert.equal(state.daScegliere, undefined)
})

test('the first version gets the digest as an automation, switched off', () => {
  const digest = getAutomations()
  assert.equal(digest.length, 1)
  assert.equal(digest[0].attiva, false)
  assert.equal(getSettings().digestOra, '')
})

test('what the update wrote is read back the same on the next start', () => {
  const before = JSON.stringify(getState().conversations)
  const written = readFileSync(dataFile(), 'utf8')
  loadStore()
  assert.equal(JSON.stringify(getState().conversations), before)
  assert.equal(readFileSync(dataFile(), 'utf8'), written)
})

test('the data of the digest versions keeps the digest at its time, with its last run', () => {
  placeOld('digest-era.json')
  loadStore()
  const [digest] = getAutomations()
  assert.equal(digest.attiva, true)
  assert.equal(digest.ora, '07:30')
  assert.equal(digest.esito?.giorno, '2026-12-08')
  assert.equal(getSettings().digestOra, '07:30')
})

test('the old single note becomes the note of the base project', () => {
  const [base] = getSettings().quaderni
  assert.equal(base.nota, 'Mi chiamo Ada e lavoro in biblioteca.')
})

test('an API key left in clear by an old version is read, and no longer stays in clear', () => {
  assert.equal(getSettings().apiKey, 'old-clear-key')
  assert.ok(!readFileSync(dataFile(), 'utf8').includes('old-clear-key'))
})

test('an old pinned chat stays pinned, and a missing open chat does not stop the start', () => {
  const recipe = getState().conversations.find((chat) => chat.id === 'c-recipe')
  assert.equal(recipe?.fissata, true)
  // The open chat named in the file was deleted long ago: the old data still opens and works.
  const chat = createConversation()
  renameConversation(chat.id, 'Dopo l’aggiornamento')
  loadStore()
  assert.ok(getState().conversations.some((one) => one.title === 'Dopo l’aggiornamento'))
  assert.ok(getState().conversations.some((one) => one.id === 'c-recipe'))
})
