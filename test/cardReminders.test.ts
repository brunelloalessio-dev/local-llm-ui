// «Remind me» on the card of a paper and of a meeting, on a computer without Reminders (Windows): a file for the calendar
// opens, the card says so, and a file that does not open leaves the card as it was.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import { shell } from 'electron'
import { decideMinutes } from '../src/main/minutesDecision'
import { decidePaper } from '../src/main/papers'
import { createConversation, getConversation, loadStore, saveConversation, updateSettings } from '../src/main/store'
import { localDay } from '../src/shared/dayKey'
import { TESTI } from '../src/shared/lingue/index'
import type { UiMessage } from '../src/shared/types'

const words = TESTI.it.week.deadlines
const real = process.platform
/** Makes this computer look like another one. */
const pretend = (platform: string): void => void Object.defineProperty(process, 'platform', { value: platform })
/** A day some days from now, as the cards keep it. */
function dayIn(days: number): string {
  const now = new Date()
  return localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
}
/** The files opened, as they were written, and what the computer answers when asked to open one. */
let opened: string[] = []
let answer = ''

before(() => {
  loadStore()
  pretend('win32')
  shell.openPath = async (path) => {
    if (!answer) opened.push(readFileSync(path, 'utf8'))
    return answer
  }
})
after(() => pretend(real))
beforeEach(() => {
  opened = []
  answer = ''
  updateSettings({ calendarWriteOn: true })
})

/** A saved chat with an answer that holds one card. @returns its id */
function chatWith(card: Partial<UiMessage>): string {
  const chat = createConversation()
  chat.messages.push({ id: 'answer', role: 'assistant', content: 'Ecco.', ...card } as UiMessage)
  saveConversation(chat)
  return chat.id
}
const cards = (id: string): UiMessage => getConversation(id)!.messages[0]
const bill = (day: string): Partial<UiMessage> =>
  ({
    paper: {
      kind: 'bill',
      name: 'Bolletta della luce',
      from: 'Luce Chiara',
      day,
      cents: 8240,
      photo: 0,
      text: 'Totale'
    }
  }) as Partial<UiMessage>
const meeting = (...days: string[]): Partial<UiMessage> => ({
  minutes: {
    document: 'Riunione di condominio',
    decisions: [],
    tasks: days.map((day, n) => ({ what: `Compito ${n + 1}`, who: 'Paolo', when: '', day, quote: '' }))
  }
})

test('the reminder of a paper opens a file, once, and the card says it was a file', async () => {
  const id = chatWith(bill(dayIn(20)))
  const click = { day: dayIn(20), cents: 8240, before: 3 }
  assert.deepEqual(await decidePaper(id, 'answer', click, ''), { ok: true, errore: undefined })
  assert.equal(opened.length, 1)
  assert.match(opened[0], new RegExp(`DTSTART;VALUE=DATE:${dayIn(17).replaceAll('-', '')}`))
  assert.match(opened[0], /Bolletta della luce/)
  assert.equal(cards(id).paper?.reminded, dayIn(17))
  assert.equal(cards(id).paper?.remindedFile, true)
  assert.equal((await decidePaper(id, 'answer', click, '')).ok, true)
  assert.equal(opened.length, 1)
})

test('two clicks at the same moment on a paper open one file', async () => {
  const id = chatWith(bill(dayIn(20)))
  const click = { day: dayIn(20), cents: 8240, before: 0 }
  await Promise.all([decidePaper(id, 'answer', click, ''), decidePaper(id, 'answer', click, '')])
  assert.equal(opened.length, 1)
})

test('a file that does not open, a day gone by or the switch off leave the paper to be done again', async () => {
  const id = chatWith(bill(dayIn(20)))
  const click = { day: dayIn(20), cents: 8240, before: 0 }
  answer = 'No application is associated'
  assert.deepEqual(await decidePaper(id, 'answer', click, ''), {
    ok: false,
    errore: TESTI.it.calendar.event.fileFailed
  })
  answer = ''
  assert.equal((await decidePaper(id, 'answer', { ...click, day: dayIn(-2) }, '')).errore, words.gone)
  updateSettings({ calendarWriteOn: false })
  assert.equal((await decidePaper(id, 'answer', click, '')).errore, words.writeOff)
  assert.equal((await decidePaper(id, 'answer', click, 'Serve il codice')).errore, 'Serve il codice')
  assert.equal(cards(id).paper?.reminded, undefined)
  assert.deepEqual(opened, [])
})

test('the ticked tasks of a meeting open a file each, and those already done are not opened again', async () => {
  const id = chatWith(meeting(dayIn(10), dayIn(12), ''))
  assert.deepEqual(await decideMinutes(id, 'answer', { tasks: [0], before: 1 }, ''), { ok: true })
  assert.deepEqual(await decideMinutes(id, 'answer', { tasks: [0, 1, 2], before: 1 }, ''), { ok: true })
  assert.equal(opened.length, 2)
  assert.match(opened[1], /Compito 2/)
  assert.deepEqual(
    cards(id).minutes?.tasks.map(({ reminded, remindedFile }) => [reminded, remindedFile]),
    [
      [dayIn(9), true],
      [dayIn(11), true],
      [undefined, undefined]
    ]
  )
  // Only the one without a day is left: there is nothing to open.
  assert.equal((await decideMinutes(id, 'answer', { tasks: [0, 1, 2], before: 1 }, '')).errore, words.gone)
})

test('a meeting whose file does not open keeps its task to do, and a phone that may not write is told', async () => {
  const id = chatWith(meeting(dayIn(10)))
  answer = 'No application is associated'
  const click = { tasks: [0], before: 0 }
  assert.equal((await decideMinutes(id, 'answer', click, '')).errore, TESTI.it.calendar.event.fileFailed)
  assert.equal((await decideMinutes(id, 'answer', click, 'Serve il codice')).errore, 'Serve il codice')
  assert.equal(cards(id).minutes?.tasks[0].reminded, undefined)
  // The list needs no permission: it stays in Fioca.
  assert.deepEqual(await decideMinutes(id, 'answer', { tasks: [0], list: true }, 'Serve il codice'), { ok: true })
  assert.equal(cards(id).minutes?.tasks[0].listed, true)
})
