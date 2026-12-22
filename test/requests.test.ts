// Checks that what arrives from the network is checked before use (`shared/requests.ts`): wrong
// shapes break nothing and change nothing.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { notebooksFolder } from '../src/main/paths'
import { createService } from '../src/main/service'
import {
  createConversation,
  getConversation,
  getSettings,
  getState,
  loadStore,
  updateSettings
} from '../src/main/store'
import { OPERATION_NAMES } from '../src/shared/operations'
import { receivedSettings, chatRequest } from '../src/shared/requests'

// ! Random values can put back the default address, that is the real Ollama: nothing leaves here.
globalThis.fetch = async () => {
  throw new Error('fetch failed')
}

loadStore()
const service = createService(() => {})
// Who is asking: another device or the computer that acts as the server.
const fromOutside = { remoto: true }
const fromComputer = { remoto: false }

test('no operation fails on values of the wrong shape', async () => {
  // A «toString» that is not a function crashes whoever tries to turn it into text.
  const odd = { toString: 1, valueOf: 1 }
  const fields = [
    'id',
    'title',
    'model',
    'quadernoId',
    'conversationId',
    'messageId',
    'tieni',
    'fissata',
    'mode',
    'webSearch'
  ]
  const settingNames = Object.keys(getSettings())
  for (const value of [undefined, null, 7, true, '', 'x'.repeat(5000), [], ['a'], {}, odd]) {
    const body = Object.fromEntries([...fields, ...settingNames].map((field) => [field, value]))
    for (const name of OPERATION_NAMES) {
      // The trial would start the model, and the file would really open.
      if (name === 'provaAutomazione' || name === 'apriQuaderno') continue
      for (const who of [fromOutside, fromComputer])
        await assert.doesNotReject(async () => service[name](body, who), name)
    }
  }
})

test('settings of the wrong shape do not change the earlier ones', () => {
  updateSettings({
    numCtx: 12000,
    temperature: 0.7,
    maxResults: 3,
    retentionDays: 90,
    digestOra: '08:15',
    think: false
  })
  const earlier = structuredClone(getSettings())
  service.saveSettings(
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
    fromComputer
  )
  assert.deepEqual(getSettings(), earlier)
})

test('a broken list of projects does not delete the projects or their files', () => {
  updateSettings({
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: 'Abito a Torino.' },
      { id: 'casa', nome: 'Casa', nota: 'Il gatto si chiama Tito.' }
    ],
    quadernoId: 'personale'
  })
  const file = join(notebooksFolder(), 'casa.md')
  assert.ok(existsSync(file))
  const earlier = structuredClone(getSettings().quaderni)
  for (const notebooks of [
    'x',
    null,
    [],
    {},
    [null],
    [{ nome: 'senza id' }],
    [{ id: 'personale' }, { id: 'casa', nota: 5 }]
  ]) {
    service.saveSettings({ quaderni: notebooks, nota: 'altro' }, fromOutside)
    assert.deepEqual(getSettings().quaderni, earlier, JSON.stringify(notebooks))
    assert.ok(existsSync(file))
  }
})

test('a project sent without a note still saves', () => {
  const before = getSettings().quaderni
  service.saveSettings({ quaderni: [{ id: 'personale', nome: 'Personale' }], quadernoId: 'personale' }, fromOutside)
  assert.equal(getSettings().quaderni[0]?.nota, '')
  service.saveSettings({ quaderni: before, quadernoId: getSettings().quadernoId }, fromComputer)
})

test('what the pages send, old ones too, gets through as before', () => {
  const all = getSettings()
  // The Settings send back every field, with numbers already numbers.
  assert.deepEqual(receivedSettings({ ...all }), all)
  assert.deepEqual(receivedSettings({ quadernoId: 'casa' }), { quadernoId: 'casa' })
  assert.deepEqual(receivedSettings({ nota: 'solo la nota', digestOra: '' }), { nota: 'solo la nota', digestOra: '' })
  // From the window the fields left empty can arrive as undefined.
  const notebooks = [{ id: 'personale', nome: 'Personale', nota: '', consegna: undefined, fonti: undefined }]
  assert.deepEqual(receivedSettings({ quaderni: notebooks }), { quaderni: notebooks })

  service.saveSettings({ ...all, temperature: 1.2, numCtx: 999999 }, fromOutside)
  assert.equal(getSettings().temperature, 1.2)
  assert.equal(getSettings().numCtx, 131072)
  // Without naming the project, as the first versions did.
  // A temporary chat left by an earlier test does not count: a new chat lets it go.
  const saved = () => getState().conversations.filter((chat) => !chat.temporary).length
  const countBefore = saved()
  service.createConversation({}, fromOutside)
  assert.equal(saved(), countBefore + 1)
})

test('a chat changes only with values that exist', () => {
  const chat = createConversation()
  service.patchConversation({ id: chat.id, mode: 'poesia', model: { a: 1 }, webSearch: 'no' }, fromOutside)
  assert.deepEqual([chat.mode, chat.model, chat.webSearch], ['chat', getSettings().defaultModel, true])
  service.patchConversation({ id: chat.id, mode: 'recap', model: 'gemma4:12b-it-qat', webSearch: false }, fromOutside)
  assert.deepEqual([chat.mode, chat.model, chat.webSearch], ['recap', 'gemma4:12b-it-qat', false])

  service.renameConversation({ id: chat.id, title: 'Spesa' }, fromOutside)
  service.renameConversation({ id: chat.id, title: 12 }, fromOutside)
  service.renameConversation({ id: chat.id }, fromOutside)
  assert.equal(getConversation(chat.id)?.title, 'Spesa')

  service.fissaConversazione({ id: chat.id, fissata: true }, fromOutside)
  service.fissaConversazione({ id: chat.id, fissata: 'false' }, fromOutside)
  assert.equal(chat.fissata, true)

  chat.messages = [
    { id: 'm', role: 'assistant', content: 'Ciao', memoria: { righe: ['Abita a Torino.'], stato: 'proposta' } }
  ]
  service.decidiMemoria({ conversationId: chat.id, messageId: 'm', tieni: 'false' }, fromOutside)
  assert.equal(chat.messages[0].memoria?.stato, 'proposta')

  // An id that belongs to no chat, and a list in place of an id.
  service.setActive({ id: chat.id }, fromOutside)
  service.setActive({ id: 'inventato' }, fromOutside)
  service.deleteConversation({ id: [chat.id] }, fromOutside)
  assert.equal(getState().activeId, chat.id)
  assert.ok(getConversation(chat.id))
  service.setActive({ id: '' }, fromOutside)
  assert.equal(getState().activeId, null)
})

test('a crooked reply request does not get in, one of Lume’s does', () => {
  const good = {
    conversationId: 'c',
    userId: 'u',
    assistantId: 'a',
    text: 'Ciao',
    mode: 'chat',
    model: 'm',
    webSearch: false
  }
  assert.equal(chatRequest(good)?.text, 'Ciao')
  for (const crooked of [
    null,
    'ciao',
    { ...good, model: {} },
    { ...good, mode: 'altro' },
    { ...good, text: 3 },
    { ...good, userId: '' }
  ]) {
    assert.equal(chatRequest(crooked), null)
  }
  const cleaned = chatRequest({
    ...good,
    image: 7,
    documento: { nome: 1 },
    documenti: [{ nome: 'a', testo: 'b' }, null],
    versioni: [null, { content: 'x' }]
  })
  assert.equal(cleaned?.image, undefined)
  assert.equal(cleaned?.documento, undefined)
  assert.equal(cleaned?.documenti?.length, 1)
  assert.equal(cleaned?.versioni?.length, 1)
  // From the panel beside the open chat: only a true counts.
  assert.equal(chatRequest({ ...good, beside: true })?.beside, true)
  assert.equal(chatRequest({ ...good, beside: 'sì' })?.beside, undefined)
  // Only an id of a procedure travels: its text is read on the computer.
  assert.equal(chatRequest({ ...good, procedureId: 'p1' })?.procedureId, 'p1')
  assert.equal(chatRequest({ ...good, procedureId: 7 })?.procedureId, undefined)
  assert.equal(chatRequest({ ...good, procedureId: 'x'.repeat(81) })?.procedureId, undefined)
})

test('photos: the list is cleaned and capped, the single field stays readable', async () => {
  const { photosOf, withPhotos } = await import('../src/shared/attachments')
  const { MAX_PHOTOS } = await import('../src/shared/limits')
  assert.deepEqual(photosOf({ image: 'a' }), ['a'])
  assert.deepEqual(photosOf({ image: 'a', images: ['b', 'c'] }), ['b', 'c'])
  assert.equal(photosOf({ images: ['1', '2', '3', '4', '5', '6'] }).length, MAX_PHOTOS)
  assert.deepEqual(withPhotos([]), {})
  assert.deepEqual(withPhotos(['a', 'b']), { image: 'a', images: ['a', 'b'] })
})

test('error log: nothing personal is kept', async () => {
  const { cleanErrorText } = await import('../src/shared/errorLog')
  const cleaned = cleanErrorText(
    'fetch http://192.168.1.4:11434/api failed for mario@example.com in /Users/mario/Documents/x sk-abcdef123456'
  )
  assert.ok(!/192|mario|Users|abcdef/.test(cleaned), cleaned)
  for (const leak of [
    'getaddrinfo ENOTFOUND mio-nas.local',
    'ECONNREFUSED miomac.lan:11434',
    'open /Volumes/Disco/Documenti/a.pdf',
    'open D:\\Documenti\\a.pdf',
    'open \\\\server\\cartella',
    'open ~/Documents/x',
    'at ::1 and fe80::1',
    'mac 3c:22:fb:12:34:56'
  ]) {
    const out = cleanErrorText(leak)
    assert.ok(!/nas|miomac|Volumes|Documenti|server|~|::1|fe80|3c:22/.test(out), `${leak} -> ${out}`)
  }
  assert.ok(cleanErrorText('x'.repeat(500)).length <= 300)
})
