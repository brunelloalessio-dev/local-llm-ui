import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { createConversation, getSettings, getState, loadStore, renameConversation, updateSettings } from '../src/main/store'

const dati = () => join(app.getPath('userData'), 'dati.json')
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
