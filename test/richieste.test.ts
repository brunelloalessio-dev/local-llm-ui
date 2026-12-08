// Checks that what arrives from the network is checked before use (`shared/richieste.ts`): wrong
// shapes break nothing and change nothing.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { cartellaQuaderni } from '../src/main/percorsi'
import { creaServizio } from '../src/main/servizio'
import { createConversation, getConversation, getSettings, getState, loadStore, updateSettings } from '../src/main/store'
import { NOMI_OPERAZIONI } from '../src/shared/operazioni'
import { impostazioniRicevute, richiestaChat } from '../src/shared/richieste'

// ! Random values can put back the default address, that is the real Ollama: nothing leaves here.
globalThis.fetch = async () => {
  throw new Error('fetch failed')
}

loadStore()
const servizio = creaServizio(() => {})
// Who is asking: another device or the computer that acts as the server.
const daFuori = { remoto: true }
const dalComputer = { remoto: false }

test('nessuna operazione cade su valori della forma sbagliata', async () => {
  // A «toString» that is not a function crashes whoever tries to turn it into text.
  const strano = { toString: 1, valueOf: 1 }
  const campi = ['id', 'title', 'model', 'quadernoId', 'conversationId', 'messageId', 'tieni', 'fissata', 'mode', 'webSearch']
  const impostazioni = Object.keys(getSettings())
  for (const valore of [undefined, null, 7, true, '', 'x'.repeat(5000), [], ['a'], {}, strano]) {
    const corpo = Object.fromEntries([...campi, ...impostazioni].map((campo) => [campo, valore]))
    for (const nome of NOMI_OPERAZIONI) {
      // The trial would start the model, and the file would really open.
      if (nome === 'provaAutomazione' || nome === 'apriQuaderno') continue
      for (const chi of [daFuori, dalComputer]) await assert.doesNotReject(async () => servizio[nome](corpo, chi), nome)
    }
  }
})

test('impostazioni della forma sbagliata non cambiano quelle di prima', () => {
  updateSettings({ numCtx: 12000, temperature: 0.7, maxResults: 3, retentionDays: 90, digestOra: '08:15', think: false })
  const prima = structuredClone(getSettings())
  servizio.saveSettings(
    {
      numCtx: null,
      temperature: 'calda',
      maxResults: [8],
      retentionDays: null,
      digestOra: 'domani',
      think: 'false',
      soloMac: 'false',
      richiediCodice: 1,
      provider: 'altro',
      defaultModel: { nome: 'x' },
      apiKey: 12,
      sconosciuta: true
    },
    dalComputer
  )
  assert.deepEqual(getSettings(), prima)
})

test('un elenco di progetti rovinato non cancella i progetti né i loro file', () => {
  updateSettings({
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: 'Abito a Torino.' },
      { id: 'casa', nome: 'Casa', nota: 'Il gatto si chiama Tito.' }
    ],
    quadernoId: 'personale'
  })
  const file = join(cartellaQuaderni(), 'casa.md')
  assert.ok(existsSync(file))
  const prima = structuredClone(getSettings().quaderni)
  for (const quaderni of ['x', null, [], {}, [null], [{ nome: 'senza id' }], [{ id: 'personale' }, { id: 'casa', nota: 5 }]]) {
    servizio.saveSettings({ quaderni, nota: 'altro' }, daFuori)
    assert.deepEqual(getSettings().quaderni, prima, JSON.stringify(quaderni))
    assert.ok(existsSync(file))
  }
})

test('quello che mandano le pagine, anche le vecchie, passa come prima', () => {
  const tutte = getSettings()
  // The Settings send back every field, with numbers already numbers.
  assert.deepEqual(impostazioniRicevute({ ...tutte }), tutte)
  assert.deepEqual(impostazioniRicevute({ quadernoId: 'casa' }), { quadernoId: 'casa' })
  assert.deepEqual(impostazioniRicevute({ nota: 'solo la nota', digestOra: '' }), { nota: 'solo la nota', digestOra: '' })
  // From the window the fields left empty can arrive as undefined.
  const quaderni = [{ id: 'personale', nome: 'Personale', nota: '', consegna: undefined, fonti: undefined }]
  assert.deepEqual(impostazioniRicevute({ quaderni }), { quaderni })

  servizio.saveSettings({ ...tutte, temperature: 1.2, numCtx: 999999 }, daFuori)
  assert.equal(getSettings().temperature, 1.2)
  assert.equal(getSettings().numCtx, 131072)
  // Without naming the project, as the first versions did.
  const quante = getState().conversations.length
  servizio.createConversation({}, daFuori)
  assert.equal(getState().conversations.length, quante + 1)
})

test('una chat cambia solo con valori che esistono', () => {
  const chat = createConversation()
  servizio.patchConversation({ id: chat.id, mode: 'poesia', model: { a: 1 }, webSearch: 'no' }, daFuori)
  assert.deepEqual([chat.mode, chat.model, chat.webSearch], ['chat', getSettings().defaultModel, true])
  servizio.patchConversation({ id: chat.id, mode: 'recap', model: 'gemma4:12b-it-qat', webSearch: false }, daFuori)
  assert.deepEqual([chat.mode, chat.model, chat.webSearch], ['recap', 'gemma4:12b-it-qat', false])

  servizio.renameConversation({ id: chat.id, title: 'Spesa' }, daFuori)
  servizio.renameConversation({ id: chat.id, title: 12 }, daFuori)
  servizio.renameConversation({ id: chat.id }, daFuori)
  assert.equal(getConversation(chat.id)?.title, 'Spesa')

  servizio.fissaConversazione({ id: chat.id, fissata: true }, daFuori)
  servizio.fissaConversazione({ id: chat.id, fissata: 'false' }, daFuori)
  assert.equal(chat.fissata, true)

  chat.messages = [{ id: 'm', role: 'assistant', content: 'Ciao', memoria: { righe: ['Abita a Torino.'], stato: 'proposta' } }]
  servizio.decidiMemoria({ conversationId: chat.id, messageId: 'm', tieni: 'false' }, daFuori)
  assert.equal(chat.messages[0].memoria?.stato, 'proposta')

  // An id that belongs to no chat, and a list in place of an id.
  servizio.setActive({ id: chat.id }, daFuori)
  servizio.setActive({ id: 'inventato' }, daFuori)
  servizio.deleteConversation({ id: [chat.id] }, daFuori)
  assert.equal(getState().activeId, chat.id)
  assert.ok(getConversation(chat.id))
  servizio.setActive({ id: '' }, daFuori)
  assert.equal(getState().activeId, null)
})

test('una richiesta di risposta storta non entra, una di Lume sì', () => {
  const buona = { conversationId: 'c', userId: 'u', assistantId: 'a', text: 'Ciao', mode: 'chat', model: 'm', webSearch: false }
  assert.equal(richiestaChat(buona)?.text, 'Ciao')
  for (const storta of [null, 'ciao', { ...buona, model: {} }, { ...buona, mode: 'altro' }, { ...buona, text: 3 }, { ...buona, userId: '' }]) {
    assert.equal(richiestaChat(storta), null)
  }
  const ripulita = richiestaChat({ ...buona, image: 7, documento: { nome: 1 }, documenti: [{ nome: 'a', testo: 'b' }, null], versioni: [null, { content: 'x' }] })
  assert.equal(ripulita?.image, undefined)
  assert.equal(ripulita?.documento, undefined)
  assert.equal(ripulita?.documenti?.length, 1)
  assert.equal(ripulita?.versioni?.length, 1)
})

