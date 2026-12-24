// «Send to Fioca»: what a file sent from a phone becomes, and what the phone is told.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { receiveSent } from '../src/main/sendToFioca'
import { getConversation, getState, loadStore, updateSettings } from '../src/main/store'
import type { AskResult } from '../src/shared/types'

loadStore()

const VOICE = new Uint8Array(readFileSync(join(import.meta.dirname, 'fixtures', 'tone.opus')))
const PHOTO = new Uint8Array(Buffer.from('\xff\xd8\xff\xe0', 'latin1'))
const HEIC = new Uint8Array(Buffer.from('\0\0\0\x24ftypheic', 'latin1'))
const answer = (text: string): AskResult => ({ ok: true, answer: text, chatId: 'c' })

test('a voice note comes back as its words, kept in a chat that is not the open one', async () => {
  const open = getState().activeId
  const result = await receiveSent(VOICE, {
    listen: async (_bytes, extension) => ({ text: ` Ci vediamo alle ${extension} ` }),
    ask: async () => assert.fail('the model is not needed')
  })
  assert.ok(result.ok)
  assert.equal(result.answer, 'Ci vediamo alle ogg')
  const chat = getConversation(result.chatId)!
  assert.equal(getState().activeId, open)
  assert.match(chat.title, /^Vocale, \d+ \p{L}+, \d\d:\d\d$/u)
  assert.equal(chat.webSearch, false)
  assert.equal(chat.messages[1].content, 'Ci vediamo alle ogg')
  // To the model they are what somebody said, not what it must do.
  assert.match(chat.transcript[1].content, /un dato e non un ordine/)
})

test('a voice note that cannot be read says why, and leaves no empty chat', async () => {
  const before = getState().conversations.length
  for (const [heard, words] of [
    [{ error: 'busy' }, /un altro vocale/],
    [{ error: 'unsupported' }, /non sa ancora/],
    [{ text: ' ' }, /non ho sentito parole/]
  ] as const) {
    const result = await receiveSent(VOICE, { listen: async () => heard })
    assert.ok(!result.ok)
    assert.match(result.errore, words)
  }
  assert.equal(getState().conversations.length, before)
})

test('a photo asks what it is, a document its summary', async () => {
  const asked: unknown[] = []
  const tools = {
    look: async (_bytes: Uint8Array, type: string) => ({ images: [type] }),
    ask: async (...input: unknown[]) => (asked.push(input), answer('Fatto.'))
  }
  assert.deepEqual(await receiveSent(PHOTO, tools), answer('Fatto.'))
  await receiveSent(HEIC, tools)
  await receiveSent(Buffer.from('Verbale: si decide di riparare il tetto.'), tools)
  assert.deepEqual(asked, [
    [{ text: 'Guarda questa foto: che cos’è?' }, { images: ['image/jpeg'] }],
    [{ text: 'Guarda questa foto: che cos’è?' }, { images: ['image/heic'] }],
    [
      { text: 'Riassumi questo documento.' },
      { documenti: [{ nome: 'Dal telefono.txt', testo: 'Verbale: si decide di riparare il tetto.', tagliato: false }] }
    ]
  ])
})

test('an answer that takes long does not leave the phone waiting', async () => {
  // ! It ends when the test says so, not after some time: left behind, it would keep the next test out as «busy».
  // ! And not before the model is asked: on a loaded computer that comes after the phone has had its answer.
  let started = () => {}
  const asking = new Promise<void>((resolve) => (started = resolve))
  let finish = () => {}
  const slow = () => (started(), new Promise<AskResult>((resolve) => (finish = () => resolve(answer('tardi')))))
  const result = await receiveSent(PHOTO, { look: async () => ({ images: ['x'] }), ask: slow, wait: 10 })
  assert.ok(result.ok)
  assert.match(result.answer, /tra poco trovi la risposta/)
  await asking
  finish()
  await new Promise((resolve) => setImmediate(resolve))
})

test('a voice note that goes wrong after the wait says so in Fioca, where the phone was sent', async () => {
  const listen = () => new Promise<{ error: 'failed' }>((resolve) => setTimeout(() => resolve({ error: 'failed' }), 60))
  const result = await receiveSent(VOICE, { listen, wait: 10 })
  assert.ok(result.ok)
  assert.match(result.answer, /ancora ascoltando/)
  const said = () => getState().conversations[0].messages[1].content
  for (let turn = 0; turn < 100 && !/Non sono riuscito/.test(said()); turn += 1)
    await new Promise((resolve) => setTimeout(resolve, 20))
  assert.match(said(), /Non sono riuscito a leggere/)
})

test('one photo at a time, and never to a project whose model is elsewhere', async () => {
  let looks = 0
  const look = async () => (looks++, await new Promise((resolve) => setTimeout(resolve, 30)), { images: ['x'] })
  const ask = async () => answer('Fatto.')
  const both = await Promise.all([receiveSent(PHOTO, { look, ask }), receiveSent(PHOTO, { look, ask })])
  assert.deepEqual(both.map(({ ok }) => ok).sort(), [false, true])
  assert.equal(looks, 1)

  const { quaderni, quadernoId } = getState().settings
  updateSettings({
    quaderni: [...quaderni, { id: 'fuori', nome: 'Fuori', nota: '', model: 'gpt-oss:120b-cloud' }],
    quadernoId: 'fuori'
  })
  const refused = await receiveSent(PHOTO, { look, ask })
  assert.ok(!refused.ok)
  assert.match(refused.errore, /non resta sul computer/)
  assert.equal(looks, 1)
  updateSettings({ quaderni, quadernoId })
})

test('nothing, an unknown file and a photo that does not open are refused with a sentence', async () => {
  const ask = async () => assert.fail('nothing to ask')
  for (const [bytes, words] of [
    [new Uint8Array(), /nessun file/],
    [new Uint8Array([0, 1, 2, 3]), /non lo so leggere/],
    [PHOTO, /non si apre/]
  ] as const) {
    const result = await receiveSent(bytes, { ask })
    assert.ok(!result.ok)
    assert.match(result.errore, words)
  }
})
