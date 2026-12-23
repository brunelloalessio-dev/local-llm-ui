// The Telegram bot: who is let in, how long answers are cut, and what the loop does with an update.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { sendAutomationResult } from '../src/main/bot/telegramResults'
import type { Automation } from '../src/shared/automations'
import { handleUpdate, telegramApi, type TelegramApi, type TelegramUpdate } from '../src/main/bot/telegram'
import { createConversation, getSettings, loadStore, saveConversation, updateSettings } from '../src/main/store'
import { isAllowed, splitReply, telegramIds } from '../src/shared/telegram'
import { receivedSettings } from '../src/shared/requests'

loadStore()

/** An api that remembers what it was asked to send. */
function recorder(): { api: TelegramApi; sent: string[] } {
  const sent: string[] = []
  return {
    sent,
    api: {
      send: async (_chat, text) => void sent.push(text),
      typing: async () => {}
    }
  }
}

/** A private message from `id`. */
const message = (id: number, text: string, date = Math.floor(Date.now() / 1000)): TelegramUpdate => ({
  update_id: 1,
  message: { date, text, chat: { id, type: 'private' }, from: { id, first_name: 'Ada' } }
})

test('the ids are read from free text, without repeats or junk', () => {
  assert.deepEqual(telegramIds('123, 456 123 abc\n789'), ['123', '456', '789'])
  assert.deepEqual(telegramIds(''), [])
  assert.deepEqual(telegramIds('@nome 12x'), [])
})

test('an empty list lets nobody in', () => {
  assert.equal(isAllowed('', 5), false)
  assert.equal(isAllowed('5,6', 6), true)
  assert.equal(isAllowed('5,6', '7'), false)
})

test('a long answer is cut under the limit at a space or a line, and nothing is lost', () => {
  const text = Array.from({ length: 900 }, (_, i) => `parola${i}`).join(' ')
  const pieces = splitReply(text, 1000)
  assert.ok(pieces.length > 1)
  assert.ok(pieces.every((piece) => piece.length <= 1000 && piece.length > 0))
  assert.equal(pieces.join(' '), text)
  assert.deepEqual(splitReply('   '), [])
  assert.equal(splitReply('x'.repeat(5000)).length, 2)
})

test('the token and the ids are saved and checked, and the list is cleaned', () => {
  updateSettings({ telegramOn: true, telegramToken: ' abc:def ', telegramUsers: '5, x, 6, 5' })
  const settings = getSettings()
  assert.equal(settings.telegramToken, 'abc:def')
  assert.equal(settings.telegramUsers, '5,6')
  assert.equal('telegramOn' in receivedSettings({ telegramOn: 'sì' }), false)
  assert.equal(receivedSettings({ telegramOn: true }).telegramOn, true)
  updateSettings({ telegramOn: false, telegramToken: '', telegramUsers: '' })
})

test('only a private message from an allowed id gets an answer', async () => {
  updateSettings({ telegramUsers: '42' })
  const stranger = recorder()
  await handleUpdate(message(7, 'ciao'), stranger.api, Date.now(), async () => 'no')
  assert.deepEqual(stranger.sent, [])

  const group = recorder()
  const inGroup = message(42, 'ciao')
  inGroup.message!.chat!.type = 'group'
  await handleUpdate(inGroup, group.api, Date.now(), async () => 'no')
  assert.deepEqual(group.sent, [])

  const old = recorder()
  await handleUpdate(message(42, 'ciao', Math.floor(Date.now() / 1000) - 3600), old.api, Date.now(), async () => 'no')
  assert.deepEqual(old.sent, [])

  const friend = recorder()
  await handleUpdate(message(42, 'ciao'), friend.api, Date.now(), async (_chat, text) => `eco: ${text}`)
  assert.deepEqual(friend.sent, ['eco: ciao'])
  updateSettings({ telegramUsers: '' })
})

test('a new chat is made once per id, and /nuova closes it', async () => {
  updateSettings({ telegramUsers: '42' })
  const seen: string[] = []
  const answer = async (chat: { id: string; webSearch: boolean }) => {
    seen.push(chat.id)
    assert.equal(chat.webSearch, false)
    return 'ok'
  }
  const { api } = recorder()
  await handleUpdate(message(42, 'uno'), api, Date.now(), answer as never)
  await handleUpdate(message(42, 'due'), api, Date.now(), answer as never)
  assert.equal(seen[0], seen[1])
  await handleUpdate(message(42, '/nuova'), api, Date.now(), answer as never)
  await handleUpdate(message(42, 'tre'), api, Date.now(), answer as never)
  assert.notEqual(seen[2], seen[0])
  updateSettings({ telegramUsers: '' })
})

test('/ultima sends the last answer again, and says so when there is none', async () => {
  updateSettings({ telegramUsers: '77' })
  const { api, sent } = recorder()
  await handleUpdate(message(77, '/ultima'), api)
  assert.equal(sent.length, 1)
  const chat = createConversation({ attiva: false })
  chat.telegramId = '77'
  chat.messages.push({ id: 'a1', role: 'assistant', content: 'la risposta', createdAt: Date.now() } as never)
  saveConversation(chat)
  await handleUpdate(message(77, '/ultima'), api)
  assert.equal(sent[1], 'la risposta')
  updateSettings({ telegramUsers: '' })
})

test('the calls go to the bot address of the token and carry the right fields', async () => {
  const calls: { url: string; body: Record<string, unknown> }[] = []
  const server = createServer((request, response) => {
    let raw = ''
    request.on('data', (chunk) => (raw += chunk))
    request.on('end', () => {
      calls.push({ url: request.url ?? '', body: JSON.parse(raw) })
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ ok: true, result: [{ update_id: 9, message: { text: 'ciao' } }] }))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as { port: number }
  const api = telegramApi('123:abc', `http://127.0.0.1:${port}`)
  await api.send(5, 'ciao')
  const updates = await api.updates(3, new AbortController().signal)
  server.close()
  assert.equal(calls[0].url, '/bot123:abc/sendMessage')
  assert.deepEqual(calls[0].body, { chat_id: 5, text: 'ciao' })
  assert.equal(calls[1].url, '/bot123:abc/getUpdates')
  assert.equal(calls[1].body.offset, 3)
  assert.equal(updates[0].update_id, 9)
})

test('a busy computer and a model that is not kept here both stop the answer', async () => {
  updateSettings({ telegramUsers: '42', provider: 'openai', openaiBaseUrl: 'https://api.openai.com/v1' })
  const online = recorder()
  let asked = false
  await handleUpdate(message(42, 'ciao'), online.api, Date.now(), async () => ((asked = true), 'no'))
  assert.equal(asked, false)
  assert.equal(online.sent.length, 1)
  updateSettings({ telegramUsers: '', provider: 'ollama', openaiBaseUrl: '' })
})

test('a photo and a text file reach the model; an unknown kind and a stranger’s file do not', async () => {
  updateSettings({ telegramUsers: '42' })
  const downloads: string[] = []
  const got: { text: string; attached: unknown }[] = []
  const bot = recorder()
  bot.api.download = async (id) => (downloads.push(id), new TextEncoder().encode('riga uno'))
  const answer = async (_chat: unknown, text: string, attached: unknown) => (got.push({ text, attached }), 'ok')
  const withFile = (id: number, extra: object) => {
    const update = message(id, '')
    Object.assign(update.message!, { text: undefined }, extra)
    return update
  }
  await handleUpdate(withFile(42, { photo: [{ file_id: 'small' }, { file_id: 'big' }] }), bot.api, Date.now(), answer)
  await handleUpdate(
    withFile(42, { caption: 'leggi', document: { file_id: 'doc', file_name: 'a.txt' } }),
    bot.api,
    Date.now(),
    answer
  )
  await handleUpdate(withFile(42, { document: { file_id: 'bin', file_name: 'a.exe' } }), bot.api, Date.now(), answer)
  await handleUpdate(withFile(7, { photo: [{ file_id: 'no' }] }), bot.api, Date.now(), answer)
  assert.deepEqual(downloads, ['big', 'doc'])
  assert.equal(got.length, 2)
  assert.match(got[0].text, /foto/)
  assert.match(JSON.stringify(got[0].attached), /^\{"images":\["data:image\/jpeg;base64,/)
  assert.equal(got[1].text, 'leggi')
  assert.match(JSON.stringify(got[1].attached), /riga uno/)
  assert.equal(bot.sent.length, 3)
  updateSettings({ telegramUsers: '' })
})

test('an automation reaches the bot only with the switch on, and private readings stay home', async () => {
  const chat = createConversation({ attiva: false })
  chat.title = 'Notizie'
  chat.messages.push({ id: 'a', role: 'assistant', content: 'Tre notizie.' })
  saveConversation(chat)
  const automation = {} as Automation
  updateSettings({ telegramOn: true, telegramToken: 'abc:def', telegramUsers: '42', telegramAutomations: false })
  const off = recorder()
  await sendAutomationResult(automation, chat.id, off.api)
  assert.deepEqual(off.sent, [])
  updateSettings({ telegramAutomations: true })
  const on = recorder()
  await sendAutomationResult(automation, chat.id, on.api)
  assert.deepEqual(on.sent, ['Notizie\n\nTre notizie.'])
  chat.transcript.push({ role: 'tool', tool_name: 'leggi_calendario', content: 'dentista' })
  saveConversation(chat)
  const hidden = recorder()
  await sendAutomationResult(automation, chat.id, hidden.api)
  assert.equal(hidden.sent.length, 1)
  assert.doesNotMatch(hidden.sent[0], /Tre notizie/)
  updateSettings({ telegramOn: false, telegramToken: '', telegramUsers: '', telegramAutomations: false })
})

test('a voice note spoken to the bot is a question; one forwarded only comes back as words', async () => {
  updateSettings({ telegramUsers: '42' })
  const asked: string[] = []
  const reply = async (_chat: unknown, text: string) => (asked.push(text), 'Domani piove.')
  const listen = async (bytes: Uint8Array, extension: string) => ({
    text: ` Che tempo fa (${extension}, ${bytes.length}) `
  })
  /** The bot with a voice note of three bytes. */
  const send = async (extra: Record<string, unknown>, ear: typeof listen = listen) => {
    const { api, sent } = recorder()
    const update = message(42, '')
    delete update.message!.text
    Object.assign(update.message!, extra)
    await handleUpdate(update, { ...api, download: async () => new Uint8Array(3) }, Date.now(), reply, ear)
    return sent
  }
  assert.deepEqual(await send({ voice: { file_id: 'v' } }), ['Domani piove.'])
  assert.deepEqual(asked, ['Che tempo fa (ogg, 3)'])
  await send({ voice: { file_id: 'v' }, caption: 'Traduci in inglese' })
  assert.equal(asked[1], 'Traduci in inglese\n\nChe tempo fa (ogg, 3)')

  assert.deepEqual(await send({ voice: { file_id: 'v' }, forward_origin: { type: 'user' } }), ['Che tempo fa (ogg, 3)'])
  assert.deepEqual(await send({ audio: { file_id: 'a', file_name: 'nota.mp3' } }), ['Che tempo fa (mp3, 3)'])
  assert.match((await send({ voice: { file_id: 'v' } }, async () => ({ text: ' ' })))[0], /non ho sentito parole/)
  assert.match((await send({ voice: { file_id: 'v', file_size: 50_000_000 } }))[0], /troppo grande/)
  assert.equal(asked.length, 2)
  updateSettings({ telegramUsers: '' })
})
