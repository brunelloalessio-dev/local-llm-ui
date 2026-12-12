// Checks the operations shared by window and web page, and what another device can see and change.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createService, snapshot } from '../src/main/service'
import { getSettings, loadStore, updateSettings } from '../src/main/store'
import { OPERATION_NAMES, OPERATIONS } from '../src/shared/operations'
import type { ImportResult } from '../src/shared/types'

loadStore()

test('every operation has its code and a different address', () => {
  const service = createService(() => {})
  assert.deepEqual(Object.keys(service).sort(), [...OPERATION_NAMES].sort())
  const addresses = OPERATION_NAMES.map((name) => `${OPERATIONS[name].metodo} ${OPERATIONS[name].percorso}`)
  assert.equal(new Set(addresses).size, addresses.length)
})

test('the arguments become the body of the request', () => {
  assert.deepEqual(OPERATIONS.renameConversation.corpo('a', 'Titolo'), { id: 'a', title: 'Titolo' })
  assert.deepEqual(OPERATIONS.patchConversation.corpo('a', { mode: 'digest' }), { mode: 'digest', id: 'a' })
})

test('from another device the key is not seen and the computer’s fields do not change', () => {
  const service = createService(() => {})
  updateSettings({
    apiKey: 'segreta',
    calendarUrl: 'https://calendar.example/a.ics',
    ollamaUrl: 'http://127.0.0.1:11434'
  })
  assert.equal('apiKey' in snapshot({ remoto: true }).settings, false)
  assert.equal('calendarUrl' in snapshot({ remoto: true }).settings, false)
  assert.equal(snapshot({ remoto: false }).settings.apiKey, 'segreta')
  assert.equal(snapshot({ remoto: false }).settings.calendarUrl, 'https://calendar.example/a.ics')
  service.saveSettings(
    { ollamaUrl: 'http://altrove:1', apiKey: 'altra', calendarUrl: 'https://altro.example/a.ics', temperature: 1 },
    { remoto: true }
  )
  assert.equal(getSettings().ollamaUrl, 'http://127.0.0.1:11434')
  assert.equal(getSettings().apiKey, 'segreta')
  assert.equal(getSettings().calendarUrl, 'https://calendar.example/a.ics')
  assert.equal(getSettings().temperature, 1)
})

test('Python and address do not reach the other devices, only the name of a server elsewhere', () => {
  const earlier = getSettings()
  /** The fields that point at the computer, as another device receives them. */
  const seen = () => {
    const { pythonPath, ollamaUrl, openaiBaseUrl } = snapshot({ remoto: true }).settings
    return { pythonPath, ollamaUrl, openaiBaseUrl }
  }
  updateSettings({ ollamaUrl: 'http://127.0.0.1:11434', openaiBaseUrl: 'http://127.0.0.1:1234/v1' })
  assert.deepEqual(seen(), { pythonPath: '', ollamaUrl: '', openaiBaseUrl: '' })
  updateSettings({ provider: 'openai', openaiBaseUrl: 'https://nome:parola@esempio.test:8443/v1' })
  assert.deepEqual(seen(), { pythonPath: '', ollamaUrl: '', openaiBaseUrl: 'http://esempio.test' })
  assert.equal(snapshot({ remoto: false }).settings.pythonPath, earlier.pythonPath)
  updateSettings({ provider: earlier.provider, ollamaUrl: earlier.ollamaUrl, openaiBaseUrl: earlier.openaiBaseUrl })
})

test('from another device the expiry cannot be shortened and a copy cannot be restored', async () => {
  const service = createService(() => {})
  // A private address left by another test would count as the Calendar being on outside a Mac.
  updateSettings({
    retentionDays: 30,
    calendarUrl: '',
    calendarOn: false,
    calendarWriteOn: false,
    remindersOn: false,
    codeRunOn: false,
    filesWriteOn: false,
    apriAllAvvio: false
  })
  service.saveSettings(
    {
      retentionDays: 1,
      apriAllAvvio: true,
      calendarOn: true,
      calendarWriteOn: true,
      remindersOn: true,
      codeRunOn: true,
      filesWriteOn: true,
      calendarUrl: 'https://altro.example/a.ics'
    },
    { remoto: true }
  )
  assert.equal(getSettings().retentionDays, 30)
  assert.equal(getSettings().apriAllAvvio, false)
  // The Calendar is the computer's own: a phone cannot switch it on, nor save an address.
  assert.equal(getSettings().calendarOn, false)
  assert.equal(getSettings().calendarWriteOn, false)
  assert.equal(getSettings().remindersOn, false)
  // Running code is the computer's own too: a phone cannot switch it on.
  assert.equal(getSettings().codeRunOn, false)
  assert.equal(getSettings().filesWriteOn, false)
  assert.equal(getSettings().calendarUrl, '')
  const earlier = snapshot({ remoto: false }).conversations.length
  const copy = { conversations: [], quaderni: [] }
  const outcome = (await service.importaArchivio(copy, { remoto: true })) as ImportResult
  assert.deepEqual(
    { ok: outcome.ok, errore: outcome.errore },
    { ok: false, errore: 'Una copia si rimette solo dal computer.' }
  )
  assert.equal(outcome.state.conversations.length, earlier)
})

test('a prompt can be saved, changed and deleted from any device, and the state carries it', async () => {
  const service = createService(() => {})
  const saved = (await service.salvaPrompt({ nome: 'Riassunto', testo: 'Riassumi' }, { remoto: true })) as {
    ok: boolean
    state: { prompts?: { id: string; nome: string }[] }
  }
  assert.equal(saved.ok, true)
  const [prompt] = saved.state.prompts ?? []
  assert.equal(prompt.nome, 'Riassunto')
  const changed = (await service.salvaPrompt(
    { id: prompt.id, nome: 'Breve', testo: 'Riassumi' },
    { remoto: true }
  )) as {
    state: { prompts?: { id: string; nome: string }[] }
  }
  assert.deepEqual(
    changed.state.prompts?.map((item) => item.nome),
    ['Breve']
  )
  const empty = (await service.salvaPrompt({ testo: '  ' }, { remoto: true })) as { ok: boolean; errore?: string }
  assert.equal(empty.ok, false)
  const gone = (await service.eliminaPrompt({ id: prompt.id }, { remoto: true })) as { state: { prompts?: unknown[] } }
  assert.deepEqual(gone.state.prompts, [])
})
