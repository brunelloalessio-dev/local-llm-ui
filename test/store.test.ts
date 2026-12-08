// Checks the data on disk: daily backup, recovery from a broken file, encrypted API key and cleanup
// of old chats.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import {
  createConversation,
  notebookFile,
  getSettings,
  getState,
  loadStore,
  renameConversation,
  updateSettings
} from '../src/main/store'

/** Path of the data file, inside the temporary data. */
const dati = () => join(app.getPath('userData'), 'dati.json')
/** Path of the backup folder. */
const copie = () => join(app.getPath('userData'), 'backup')

test('si fa una copia al giorno, con i dati di prima delle modifiche', () => {
  loadStore()
  const chat = createConversation()
  renameConversation(chat.id, 'Prima')
  const nomi = readdirSync(copie())
  assert.equal(nomi.length, 1)
  assert.match(nomi[0], /^dati-\d{4}-\d{2}-\d{2}\.json$/)
})

test('se dati.json si rovina, si riparte dall’ultima copia', () => {
  const nome = readdirSync(copie())[0]
  writeFileSync(join(copie(), nome), readFileSync(dati(), 'utf8'))
  writeFileSync(dati(), '{ rotto')
  loadStore()
  assert.equal(getState().conversations[0].title, 'Prima')
  assert.ok(readdirSync(app.getPath('userData')).some((file) => file.includes('corrotto')))
})

test('la chiave del server non resta in chiaro su disco e si rilegge', () => {
  updateSettings({ apiKey: 'chiave-di-prova' })
  assert.ok(!readFileSync(dati(), 'utf8').includes('chiave-di-prova'))
  loadStore()
  assert.equal(getSettings().apiKey, 'chiave-di-prova')
  updateSettings({ apiKey: '' })
  assert.ok(!readFileSync(dati(), 'utf8').includes('apiKeyCifrata'))
})

test('una nota cambiata nel suo file non fa saltare la pulizia delle chat vecchie', () => {
  updateSettings({ retentionDays: 30 })
  const vecchia = createConversation()
  vecchia.messages = [{ id: 'm', role: 'user', content: 'Ciao' }]
  vecchia.updatedAt = Date.now() - 40 * 86_400_000
  // Creating another one saves the old one too as it is now, and it is no longer the open chat.
  createConversation()
  const file = notebookFile(getSettings().quadernoId)!
  writeFileSync(file, 'Scritta a mano nel file.\n')
  loadStore()
  assert.equal(getSettings().nota, 'Scritta a mano nel file.')
  assert.ok(!getState().conversations.some((chat) => chat.id === vecchia.id))
  assert.ok(!readFileSync(dati(), 'utf8').includes(vecchia.id))
})
