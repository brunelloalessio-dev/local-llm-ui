import assert from 'node:assert/strict'
import { test } from 'node:test'
import { creaServizio, fotografia } from '../src/main/servizio'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { NOMI_OPERAZIONI, OPERAZIONI } from '../src/shared/operazioni'

loadStore()

test('ogni operazione ha il suo codice e un indirizzo diverso', () => {
  const servizio = creaServizio(() => {})
  assert.deepEqual(Object.keys(servizio).sort(), [...NOMI_OPERAZIONI].sort())
  const indirizzi = NOMI_OPERAZIONI.map((nome) => `${OPERAZIONI[nome].metodo} ${OPERAZIONI[nome].percorso}`)
  assert.equal(new Set(indirizzi).size, indirizzi.length)
})

test('gli argomenti diventano il corpo della richiesta', () => {
  assert.deepEqual(OPERAZIONI.renameConversation.corpo('a', 'Titolo'), { id: 'a', title: 'Titolo' })
  assert.deepEqual(OPERAZIONI.patchConversation.corpo('a', { mode: 'digest' }), { mode: 'digest', id: 'a' })
})

test('da un altro dispositivo la chiave non si vede e i campi del Mac non cambiano', () => {
  const servizio = creaServizio(() => {})
  updateSettings({ apiKey: 'segreta', ollamaUrl: 'http://127.0.0.1:11434' })
  assert.equal('apiKey' in fotografia({ remoto: true }).settings, false)
  assert.equal(fotografia({ remoto: false }).settings.apiKey, 'segreta')
  servizio.saveSettings({ ollamaUrl: 'http://altrove:1', apiKey: 'altra', temperature: 1 }, { remoto: true })
  assert.equal(getSettings().ollamaUrl, 'http://127.0.0.1:11434')
  assert.equal(getSettings().apiKey, 'segreta')
  assert.equal(getSettings().temperature, 1)
})
