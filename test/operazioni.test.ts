// Checks the operations shared by window and web page, and what another device can see and change.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { creaServizio, fotografia } from '../src/main/servizio'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { NOMI_OPERAZIONI, OPERAZIONI } from '../src/shared/operazioni'
import type { ImportaRisultato } from '../src/shared/types'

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

test('agli altri dispositivi non arrivano Python e indirizzo, solo il nome di un server altrove', () => {
  const prima = getSettings()
  /** The fields that point at the computer, as another device receives them. */
  const visti = () => {
    const { pythonPath, ollamaUrl, openaiBaseUrl } = fotografia({ remoto: true }).settings
    return { pythonPath, ollamaUrl, openaiBaseUrl }
  }
  updateSettings({ ollamaUrl: 'http://127.0.0.1:11434', openaiBaseUrl: 'http://127.0.0.1:1234/v1' })
  assert.deepEqual(visti(), { pythonPath: '', ollamaUrl: '', openaiBaseUrl: '' })
  updateSettings({ provider: 'openai', openaiBaseUrl: 'https://nome:parola@esempio.test:8443/v1' })
  assert.deepEqual(visti(), { pythonPath: '', ollamaUrl: '', openaiBaseUrl: 'http://esempio.test' })
  assert.equal(fotografia({ remoto: false }).settings.pythonPath, prima.pythonPath)
  updateSettings({ provider: prima.provider, ollamaUrl: prima.ollamaUrl, openaiBaseUrl: prima.openaiBaseUrl })
})

test('da un altro dispositivo non si accorcia la scadenza e non si rimette una copia', async () => {
  const servizio = creaServizio(() => {})
  updateSettings({ retentionDays: 30 })
  servizio.saveSettings({ retentionDays: 1, apriAllAvvio: true }, { remoto: true })
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(getSettings().apriAllAvvio, false)
  const prima = fotografia({ remoto: false }).conversations.length
  const copia = { conversations: [], quaderni: [] }
  const esito = (await servizio.importaArchivio(copia, { remoto: true })) as ImportaRisultato
  assert.deepEqual({ ok: esito.ok, errore: esito.errore }, { ok: false, errore: 'Una copia si rimette solo dal computer.' })
  assert.equal(esito.state.conversations.length, prima)
})
