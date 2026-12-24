// When an automation waits to be looked at, and when it does not. Uses a fake model.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { Notification, type BrowserWindow } from 'electron'
import { checkAutomations, noteMissedRuns } from '../src/main/automationRunner'
import { notices } from '../src/main/notices'
import { saveProjectDocuments } from '../src/main/projectDocuments'
import { createService } from '../src/main/service'
import {
  createConversation,
  getAutomations,
  getState,
  loadStore,
  recordRun,
  recordUnseen,
  saveAutomation,
  saveConversation,
  updateSettings
} from '../src/main/store'
import { DIARY_ID, type Automation } from '../src/shared/automations'
import { DIARY_PROJECT, diaryText } from '../src/shared/diary'

/** Sends the answer the model holds back, so that the test can open the chat while it is being written. */
let finish: (() => void) | null = null
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    if (JSON.parse(body).stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    const write = () => void res.end(JSON.stringify({ message: { content: 'Ecco.' }, done: true }) + '\n')
    // Only the first request of a run is held: the ones after it, if any, are answered at once.
    if (finish) write()
    else finish = write
  })
})
before(() => new Promise<void>((listening) => fake.listen(0, '127.0.0.1', listening)))
after(() => {
  fake.closeAllConnections()
  fake.close()
})

const daily = { giorni: [0, 1, 2, 3, 4, 5, 6], quadernoId: '', webSearch: false, mode: 'chat', attiva: true }
/** An automation as it is now. */
const saved = (id: string): Automation => getAutomations().find((one) => one.id === id)!

/**
 * Runs one automation and says whether it is left to be looked at.
 *
 * @param id - the automation, made here
 * @param opened - its chat is opened while it writes
 * @param front - the window is in front of the person when the answer arrives
 */
async function waitsAfter(id: string, opened: boolean, front: boolean): Promise<boolean> {
  const day = (hours: number) => new Date(2026, 11, 7, hours)
  saveAutomation({ ...daily, id, nome: id, richiesta: 'Le notizie', ora: '07:00' }, day(6))
  finish = null
  const work = checkAutomations(
    day(7),
    () => {},
    () => front
  )
  for (let n = 0; n < 500 && !finish; n += 1) await new Promise((wait) => setTimeout(wait, 10))
  const chat = getState().conversations.find(({ automationId }) => automationId === id)!
  if (opened) await createService(() => {}).setActive({ id: chat.id }, { remoto: false })
  finish!()
  await work
  assert.equal(chat.messages.at(-1)?.content, 'Ecco.')
  return Boolean(saved(id).unseen)
}

test('an answer waits to be looked at unless its chat is open and in front when it arrives', async () => {
  loadStore()
  // ! Never waits for the charger: the computer running the tests may be on a low battery itself.
  updateSettings({
    ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`,
    waitForCharger: false
  })
  assert.equal(await waitsAfter('elsewhere', false, true), true)
  assert.equal(await waitsAfter('behind', true, false), true)
  assert.equal(await waitsAfter('seen', true, true), false)
})

test('only the chat of the last run says that it was looked at, not the one of the day before', async () => {
  loadStore()
  saveAutomation({ ...daily, id: 'news', nome: 'News', richiesta: 'x', ora: '07:00' })
  const chats = [1, 2].map((at) => {
    const chat = createConversation({ attiva: false })
    chat.automationId = 'news'
    saveConversation(chat)
    recordRun('news', { at, durationMs: 1, failed: false, preview: '', chatId: chat.id })
    return chat.id
  })
  recordUnseen('news', true)
  /** Opens a chat as a phone does. */
  const open = (id: string) => createService(() => {}).setActive({ id }, { remoto: true })
  await open(chats[0])
  assert.equal(saved('news').unseen, true)
  await open(chats[1])
  assert.equal(saved('news').unseen, undefined)
  // Missed after that one: opening the answer of before does not settle it.
  recordRun('news', { at: 3, durationMs: 0, failed: false, preview: '', missed: 'off' })
  recordUnseen('news', true)
  await open(chats[1])
  assert.equal(saved('news').unseen, true)
})

test('the diary is not missed on a day already written, and its notice comes also with the window in front', () => {
  loadStore()
  const at = (day: number, hours: number) => new Date(2026, 11, day, hours)
  saveAutomation({ ...daily, id: DIARY_ID, nome: 'Diario', richiesta: 'x', ora: '21:30' }, at(7, 12))
  saveProjectDocuments(DIARY_PROJECT, [
    { id: 'd', name: 'Diario 2026', text: diaryText([{ day: '2026-12-07', text: 'Scritto.' }], 'it-IT'), addedAt: 1 }
  ])
  noteMissedRuns(at(8, 9))
  assert.equal(saved(DIARY_ID).unseen, undefined)
  noteMissedRuns(at(9, 9))
  assert.deepEqual(
    saved(DIARY_ID).log?.map((run) => new Date(run.at).getDate()),
    [8]
  )
  assert.equal(saved(DIARY_ID).unseen, true)

  const fake = Notification as unknown as { isSupported: () => boolean; shown: string[] }
  fake.isSupported = () => true
  const { finished } = notices(
    () => ({ isFocused: () => true }) as BrowserWindow,
    () => {},
    () => {}
  )
  finished({ automazione: saved(DIARY_ID), chatId: '' })
  finished({ automazione: { ...saved(DIARY_ID), id: 'altra' }, chatId: 'c' })
  assert.deepEqual(fake.shown, ['Com’è andata oggi? Bastano due minuti.'])
  fake.isSupported = () => false
})
