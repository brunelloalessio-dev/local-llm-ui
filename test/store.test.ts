// Checks the data on disk: daily backup, recovery from a broken file, encrypted API key and cleanup
// of old chats.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app, safeStorage } from 'electron'
import {
  createConversation,
  notebookFile,
  getSettings,
  getState,
  loadStore,
  renameConversation,
  updateSettings
} from '../src/main/store'
import { receivedSettings } from '../src/shared/requests'

/** Path of the data file, inside the temporary data. */
const dataFile = () => join(app.getPath('userData'), 'dati.json')
/** Path of the backup folder. */
const backups = () => join(app.getPath('userData'), 'backup')

test('one copy a day is made, with the data from before the changes', () => {
  loadStore()
  const chat = createConversation()
  renameConversation(chat.id, 'Prima')
  const names = readdirSync(backups())
  assert.equal(names.length, 1)
  assert.match(names[0], /^dati-\d{4}-\d{2}-\d{2}\.json$/)
})

test('if dati.json breaks, it starts again from the last copy', () => {
  const name = readdirSync(backups())[0]
  writeFileSync(join(backups(), name), readFileSync(dataFile(), 'utf8'))
  writeFileSync(dataFile(), '{ rotto')
  loadStore()
  assert.equal(getState().conversations[0].title, 'Prima')
  assert.ok(readdirSync(app.getPath('userData')).some((file) => file.includes('corrotto')))
  // The notice says which copy, survives a restart, and only goes when dismissed.
  assert.equal(getSettings().restoredFrom, name.slice(5, -5))
  loadStore()
  assert.equal(getSettings().restoredFrom, name.slice(5, -5))
  updateSettings({ restoredFrom: '' })
  assert.equal(getSettings().restoredFrom, undefined)
})

test('a client can dismiss the restore notice but never write one', () => {
  assert.deepEqual(receivedSettings({ restoredFrom: '' }), { restoredFrom: '' })
  assert.deepEqual(receivedSettings({ restoredFrom: '2026-01-01' }), {})
})

test('the server key does not stay in clear text on disk and is read back', () => {
  updateSettings({ apiKey: 'chiave-di-prova', calendarUrl: 'https://calendar.example/segreto.ics' })
  const disk = readFileSync(dataFile(), 'utf8')
  assert.ok(!disk.includes('chiave-di-prova'))
  assert.ok(!disk.includes('segreto.ics'))
  loadStore()
  assert.equal(getSettings().apiKey, 'chiave-di-prova')
  assert.equal(getSettings().calendarUrl, 'https://calendar.example/segreto.ics')
  updateSettings({ apiKey: '', calendarUrl: '' })
  const cleared = readFileSync(dataFile(), 'utf8')
  assert.ok(!cleared.includes('apiKeyCifrata'))
  assert.ok(!cleared.includes('calendarUrlCifrata'))
})

test('a keychain that refuses does not stop the save, and nothing goes in clear', () => {
  updateSettings({ apiKey: 'chiave-di-prova' })
  const lock = safeStorage.encryptString
  safeStorage.encryptString = () => {
    throw new Error('refused')
  }
  try {
    const chat = createConversation()
    renameConversation(chat.id, 'Salvata lo stesso')
    updateSettings({ apiKey: 'chiave-nuova' })
  } finally {
    safeStorage.encryptString = lock
  }
  const disk = readFileSync(dataFile(), 'utf8')
  assert.ok(disk.includes('Salvata lo stesso'))
  assert.ok(!disk.includes('chiave-nuova'))
  loadStore()
  assert.equal(getSettings().apiKey, 'chiave-di-prova')
  updateSettings({ apiKey: '' })
})

test('a note changed in its own file does not skip the cleanup of old chats', () => {
  updateSettings({ retentionDays: 30 })
  const old = createConversation()
  old.messages = [{ id: 'm', role: 'user', content: 'Ciao' }]
  old.updatedAt = Date.now() - 40 * 86_400_000
  // Warned about long enough ago: otherwise it would stay three more days.
  old.expiryNoticed = { since: Date.now() - 4 * 86_400_000, updatedAt: old.updatedAt }
  // Creating another one saves the old one too as it is now, and it is no longer the open chat.
  createConversation()
  const file = notebookFile(getSettings().quadernoId)!
  writeFileSync(file, 'Scritta a mano nel file.\n')
  loadStore()
  assert.equal(getSettings().nota, 'Scritta a mano nel file.')
  assert.ok(!getState().conversations.some((chat) => chat.id === old.id))
  assert.ok(!readFileSync(dataFile(), 'utf8').includes(old.id))
})
