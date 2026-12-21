// Checks the automations as they run, starting with the daily digest: the move from the old setting,
// catching up, retries and one reply at a time. Uses a fake model.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { app } from 'electron'
import { checkAutomations, type Finished } from '../src/main/automationRunner'
import { startChat } from '../src/main/chat'
import { createService } from '../src/main/service'
import {
  createConversation,
  exportArchive,
  getAutomations,
  getSettings,
  getState,
  importArchive,
  loadStore,
  saveAutomation,
  setActive,
  updateSettings
} from '../src/main/store'
import { automations as words } from '../src/shared/lingue/it/automations'
import { MAX_AUTOMATIONS } from '../src/shared/limits'
import { doneMessage, type Automation } from '../src/shared/automations'
import { digestPrompt } from '../src/shared/digest'

// How the fake model behaves: what it answers and whether it looks switched off.
let answer = 'Ecco il digest.'
let off = false
/** On: the answer stays pending until `finish` is called. */
let hold = false
let finish: (() => void) | null = null
const fake = createServer((req, res) => {
  if (req.url === '/api/tags') {
    if (off) res.statusCode = 503
    return void res.end(JSON.stringify({ models: [] }))
  }
  if (req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    // Sends the whole answer and closes.
    const write = () => res.end(JSON.stringify({ message: { content: answer }, done: true }) + '\n')
    if (hold) finish = write
    else write()
  })
})
/** Address of the fake model. */
const address = () => `http://127.0.0.1:${(fake.address() as AddressInfo).port}`

before(() => new Promise<void>((listening) => fake.listen(0, '127.0.0.1', listening)))
after(() => {
  fake.closeAllConnections()
  fake.close()
})

/** A moment in December 2026, where the 7th is a Monday. */
const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes)
/** The outcome of an automation done at the first attempt on that day. */
const doneOn = (day: string) => ({ giorno: day, tentativi: 1, fatto: true, quando: 1 })

/** What an earlier version left in `dati.json`. */
type OldData = { settings?: Record<string, unknown>; digest?: unknown; automazioni?: unknown }

/** A separate computer: with the dati.json left from before, or just installed. */
function startWith(earlier?: OldData): void {
  const folder = mkdtempSync(join(app.getPath('temp'), 'caso-'))
  app.setPath('userData', folder)
  if (earlier) {
    // ! Never waits for the charger: the computer running the tests may be on a low battery itself.
    const settings = { ollamaUrl: address(), waitForCharger: false, ...earlier.settings }
    writeFileSync(
      join(folder, 'dati.json'),
      JSON.stringify({ conversations: [], activeId: null, ...earlier, settings })
    )
  }
  loadStore()
  if (!earlier) updateSettings({ ollamaUrl: address(), waitForCharger: false })
  answer = 'Ecco il digest.'
}

/** The saved file, as it is now. */
const onDisk = () => JSON.parse(readFileSync(join(app.getPath('userData'), 'dati.json'), 'utf8'))
/** The digest automation, as it is now. */
const digest = () => getAutomations().find((automation) => automation.id === 'digest')!
/** The saved chats, as they are now. */
const chat = () => getState().conversations

/**
 * One round of the automation check.
 *
 * @param when The time to pretend it is.
 * @returns The automations whose reply is ready.
 */
async function check(when: Date): Promise<Finished[]> {
  const finished: Finished[] = []
  await checkAutomations(when, (item) => finished.push(item))
  return finished
}

/** Waits up to 2 seconds for a condition, and fails if it never comes true. */
async function until(condition: () => boolean) {
  for (let n = 0; n < 200 && !condition(); n += 1) await new Promise((r) => setTimeout(r, 10))
  assert.ok(condition())
}

/**
 * An automation that is on, every day at 07:00, ready to be saved.
 *
 * @param extra Fields to change.
 */
function draft(extra: Partial<Automation>) {
  return {
    id: 'a',
    nome: 'Notizie a pranzo',
    richiesta: 'Le notizie di oggi.',
    ora: '07:00',
    giorni: [0, 1, 2, 3, 4, 5, 6],
    quadernoId: '',
    webSearch: true,
    mode: 'chat',
    attiva: true,
    ...extra
  }
}

test('the digest that was on stays on at the same time, and on the day of the move it does not run again', async () => {
  startWith({ settings: { digestOra: '06:15' }, digest: doneOn('2026-12-07') })
  assert.equal(getAutomations().length, 1)
  assert.deepEqual(
    { ora: digest().ora, attiva: digest().attiva, esito: digest().esito, richiesta: digest().richiesta },
    { ora: '06:15', attiva: true, esito: doneOn('2026-12-07'), richiesta: digestPrompt(false) }
  )
  assert.equal(getSettings().digestOra, '06:15')
  assert.equal(onDisk().automazioni.length, 1)
  await check(at(7, 8))
  assert.equal(chat().length, 0)
  await check(at(8, 6, 15))
  assert.equal(chat().length, 1)
})

test('at the move, today’s not yet run is caught up, one already failed three times is not', async () => {
  startWith({ settings: { digestOra: '06:15' }, digest: doneOn('2026-12-06') })
  await check(at(7, 8))
  assert.equal(chat().length, 1)

  startWith({
    settings: { digestOra: '06:15' },
    digest: { giorno: '2026-12-07', tentativi: 3, fatto: false, quando: 1 }
  })
  await check(at(7, 8))
  assert.equal(chat().length, 0)
})

test('who had it off and who installs now find it off, at 07:30', async () => {
  for (const earlier of [{ settings: { digestOra: '' }, digest: doneOn('2026-12-01') }, undefined]) {
    startWith(earlier)
    assert.equal(getAutomations().length, 1)
    assert.deepEqual({ ora: digest().ora, attiva: digest().attiva }, { ora: '07:30', attiva: false })
    assert.equal(getSettings().digestOra, '')
    assert.equal(onDisk().automazioni.length, 1)
    await check(at(7, 7, 31))
    assert.equal(chat().length, 0)
  }
})

test('the move is done once only: an empty list stays empty', async () => {
  startWith({ settings: { digestOra: '07:30' }, automazioni: [] })
  loadStore()
  assert.deepEqual(getAutomations(), [])
  assert.deepEqual(onDisk().automazioni, [])
  // What is read tells the truth: no digest is on.
  assert.equal(getSettings().digestOra, '')
  await check(at(7, 7, 31))
  assert.equal(chat().length, 0)
  // Whoever turns it on again from the Settings finds it.
  updateSettings({ digestOra: '07:30' }, at(7, 6))
  assert.equal(digest().attiva, true)
  assert.equal(getSettings().digestOra, '07:30')
})

test('the request of the digest stays that of the moment of the move', () => {
  const notebooks = [{ id: 'personale', nome: 'Personale', nota: '', fonti: 'https://example.org' }]
  startWith({ settings: { quaderni: notebooks } })
  assert.equal(digest().richiesta, digestPrompt(true))
  updateSettings({ quaderni: [{ id: 'personale', nome: 'Personale', nota: '' }] })
  loadStore()
  assert.equal(digest().richiesta, digestPrompt(true))
})

test('turned on or moved when today’s time is already past, it waits for tomorrow', async () => {
  startWith()
  updateSettings({ digestOra: '07:30' }, at(7, 8))
  await check(at(7, 8, 1))
  assert.equal(chat().length, 0)
  // The Settings save everything again, also what was not touched.
  updateSettings({ ...getSettings() }, at(7, 9))
  assert.equal(digest().dal, at(7, 8).getTime())
  await check(at(8, 7, 30))
  // The status check gives up after a moment. A busy computer can miss one round; the app tries again.
  if (chat().length === 0) await check(at(8, 7, 31))
  assert.equal(chat().length, 1)

  // Moved later after it was done: that is enough for today.
  updateSettings({ digestOra: '09:00' }, at(8, 8))
  await check(at(8, 9))
  assert.equal(chat().length, 1)

  // Moved earlier, to a time already past.
  updateSettings({ digestOra: '06:00' }, at(9, 12))
  await check(at(9, 12, 1))
  assert.equal(chat().length, 1)
  await check(at(10, 6))
  assert.equal(chat().length, 2)

  updateSettings({ digestOra: '' }, at(10, 10))
  assert.deepEqual({ ora: digest().ora, attiva: digest().attiva }, { ora: '06:00', attiva: false })
  assert.equal(getSettings().digestOra, '')
  const dal = digest().dal
  updateSettings({ ...getSettings() }, at(10, 11))
  assert.equal(digest().dal, dal)
  updateSettings({ digestOra: '06:00' }, at(11, 8))
  await check(at(11, 8, 1))
  assert.equal(chat().length, 2)
})

test('it prepares the chat without moving the open one', async () => {
  startWith()
  const open = createConversation()
  setActive(open.id)
  // Even with a project chosen, the morning digest stays out of the folders.
  updateSettings({ quaderni: [...getSettings().quaderni, { id: 'casa', nome: 'Casa', nota: '' }], quadernoId: 'casa' })
  updateSettings({ digestOra: '07:30' }, at(7, 7))
  const finished = await check(at(7, 7, 31))
  const prepared = chat().find((item) => item.digestDel === '2026-12-07')!
  assert.deepEqual(
    finished.map((item) => item.chatId),
    [prepared.id]
  )
  assert.equal(doneMessage(finished[0].automazione, words), 'Il digest di oggi è pronto.')
  assert.equal(prepared.title, 'Digest del 07/12')
  assert.equal(prepared.quadernoId, 'personale')
  assert.equal(prepared.mode, 'digest')
  assert.equal(prepared.webSearch, true)
  assert.equal(prepared.messages[0].content, digestPrompt(false))
  assert.equal(prepared.messages.at(-1)?.content, 'Ecco il digest.')
  assert.equal(getState().activeId, open.id)
  assert.equal(digest().esito?.fatto, true)
  const chatsBefore = chat().length
  assert.deepEqual(await check(at(7, 7, 45)), [])
  assert.equal(chat().length, chatsBefore)
})

test('if it goes wrong it retries later, and only the last time leaves the chat', async () => {
  startWith()
  updateSettings({ digestOra: '07:30' }, at(7, 7))
  answer = ''
  assert.deepEqual(await check(at(7, 7, 31)), [])
  assert.equal(chat().length, 0)
  assert.deepEqual(
    { fatto: digest().esito?.fatto, tentativi: digest().esito?.tentativi },
    { fatto: false, tentativi: 1 }
  )
  await check(at(7, 7, 40))
  assert.equal(digest().esito?.tentativi, 1)
  await check(at(7, 7, 46))
  assert.equal(chat().length, 0)
  await check(at(7, 8, 1))
  assert.equal(digest().esito?.tentativi, 3)
  assert.equal(chat().length, 1)
  assert.ok(chat()[0].messages.at(-1)?.error)
  await check(at(7, 8, 30))
  assert.equal(chat().length, 1)
})

test('if the model does not answer the attempt does not count', async () => {
  startWith()
  updateSettings({ digestOra: '07:30' }, at(7, 7))
  off = true
  await check(at(7, 7, 31))
  off = false
  assert.equal(chat().length, 0)
  assert.equal(digest().esito, undefined)
  await check(at(7, 7, 32))
  assert.equal(digest().esito?.tentativi, 1)
  assert.equal(chat().length, 1)
})

test('one at a time, first the one waiting longest, each in its own project', async () => {
  startWith()
  updateSettings({ quaderni: [...getSettings().quaderni, { id: 'casa', nome: 'Casa', nota: '' }] })
  saveAutomation(draft({ id: 'tarda', ora: '08:00', quadernoId: 'casa', mode: 'recap', webSearch: false }), at(7, 6))
  saveAutomation(draft({ id: 'presto', nome: 'Il meteo', quadernoId: 'sparito' }), at(7, 6))

  const [earlier] = await check(at(7, 9))
  assert.equal(chat().length, 1)
  assert.equal(earlier.automazione.id, 'presto')
  assert.equal(doneMessage(earlier.automazione, words), '«Il meteo»: la risposta è pronta.')
  assert.deepEqual(
    { title: chat()[0].title, quadernoId: chat()[0].quadernoId, digestDel: chat()[0].digestDel },
    { title: 'Il meteo · 07/12', quadernoId: 'personale', digestDel: undefined }
  )

  const [second] = await check(at(7, 9, 1))
  const late = chat().find((item) => item.id === second.chatId)!
  assert.deepEqual(
    { title: late.title, quadernoId: late.quadernoId, mode: late.mode, webSearch: late.webSearch },
    { title: 'Notizie a pranzo · 07/12', quadernoId: 'casa', mode: 'recap', webSearch: false }
  )
  assert.deepEqual(await check(at(7, 9, 2)), [])
})

test('one that cannot be saved does not get in', () => {
  startWith()
  assert.equal(saveAutomation(draft({ richiesta: '  ' })), null)
  assert.equal(getAutomations().length, 1)
  for (let n = 1; n < MAX_AUTOMATIONS; n += 1) assert.ok(saveAutomation(draft({ id: String(n) })))
  assert.equal(saveAutomation(draft({ id: 'di-troppo' })), null)
  assert.ok(saveAutomation(draft({ id: '1', nome: 'Cambiata' })))
  assert.equal(getAutomations().length, MAX_AUTOMATIONS)
})

test('with a reply in progress it waits, and while it writes one no other starts', async () => {
  startWith()
  saveAutomation(draft({ id: 'una' }), at(7, 6))
  saveAutomation(draft({ id: 'due' }), at(7, 6))
  hold = true
  finish = null
  const byHand = createConversation()
  const question = startChat(() => {}, {
    conversationId: byHand.id,
    userId: 'u',
    assistantId: 'r',
    text: 'ciao',
    mode: 'chat',
    model: 'm',
    webSearch: false
  })
  await until(() => finish !== null)
  await check(at(7, 7))
  assert.equal(chat().length, 1)
  assert.ok(getAutomations().every((automation) => !automation.esito))
  finish!()
  await question

  finish = null
  const work = check(at(7, 7, 1))
  await until(() => finish !== null)
  await check(at(7, 7, 2))
  assert.equal(chat().length, 2)
  hold = false
  finish!()
  assert.equal((await work).length, 1)
})

test('caught up after midnight it is today’s digest, and tonight it is due again', async () => {
  startWith()
  updateSettings({ digestOra: '23:00' }, at(7, 12))
  await check(at(8, 2))
  assert.deepEqual(
    { digestDel: chat()[0].digestDel, title: chat()[0].title, appuntamento: digest().esito?.giorno },
    { digestDel: '2026-12-08', title: 'Digest del 08/12', appuntamento: '2026-12-07' }
  )
  await check(at(8, 2, 30))
  assert.equal(chat().length, 1)
  await check(at(8, 23))
  assert.equal(chat().length, 2)
})

test('deleted while it writes, it does not come back a quarter of an hour later', async () => {
  startWith()
  updateSettings({ digestOra: '07:30' }, at(7, 7))
  hold = true
  finish = null
  const work = check(at(7, 7, 31))
  await until(() => finish !== null)
  await createService(() => {}).deleteConversation({ id: chat()[0].id }, { remoto: false })
  hold = false
  assert.deepEqual(await work, [])
  assert.equal(digest().esito?.fatto, true)
  await check(at(7, 7, 50))
  assert.equal(chat().length, 0)
})

test('restoring a copy does not touch the automations', () => {
  startWith()
  updateSettings({ digestOra: '07:30' }, at(7, 7))
  saveAutomation(draft({}), at(7, 7))
  const earlier = structuredClone(getAutomations())
  assert.ok(importArchive(structuredClone(exportArchive())).ok)
  loadStore()
  assert.deepEqual(getAutomations(), earlier)
  assert.equal(getSettings().digestOra, '07:30')
})
