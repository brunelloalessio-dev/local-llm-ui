// The Calendar tool: what the model may ask, what the helper returns, and when it is offered.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calendarModelNote,
  calendarRange,
  mentionsCalendar,
  parseCalendarReading,
  withoutCalendar
} from '../src/shared/calendar'
import { CALENDAR_MAX_DAYS } from '../src/shared/limits'
import { stepsSummary } from '../src/shared/workSummary'
import { it } from '../src/shared/lingue/it'
import { en } from '../src/shared/lingue/en'
import { toolsFor } from '../src/main/ollama'
import { calendarBlock, calendarBlockFor, calendarReadError } from '../src/main/reply/calendarCall'
import { defaultSettings } from '../src/main/storage/settings'

test('a missing end stays one day, and a cut reading names the next day to ask for', () => {
  assert.deepEqual(calendarRange({ da_giorno: 5 }), { first: 5, last: 5 })
  const today = new Date(2026, 11, 9)
  const event = {
    title: 'Dentista',
    start: '2026-12-11 09:30',
    end: '2026-12-11 10:00',
    allDay: false,
    calendar: 'Personale'
  }
  const cut = (total: number, shown: number, lastDay: string, nextDay: number) =>
    `${shown}/${total} after ${lastDay} from ${nextDay}`
  assert.equal(
    calendarModelNote({ events: [event], total: 80, cut: true }, 'DATI', cut, today),
    'DATI 1/80 after 2026-12-11 from 3'
  )
  assert.equal(calendarModelNote({ events: [event], total: 1, cut: false }, 'DATI', cut, today), 'DATI')
})

test('the days default to today, and a wide range is cut', () => {
  assert.deepEqual(calendarRange({}), { first: 0, last: 0 })
  assert.deepEqual(calendarRange({ da_giorno: 1 }), { first: 1, last: 1 })
  assert.deepEqual(calendarRange({ da_giorno: '2', a_giorno: 4 }), { first: 2, last: 4 })
  assert.deepEqual(calendarRange({ da_giorno: 5, a_giorno: 1 }), { first: 5, last: 5 })
  assert.equal(calendarRange({ da_giorno: 0, a_giorno: 9999 }).last, CALENDAR_MAX_DAYS - 1)
  assert.deepEqual(calendarRange({ da_giorno: 'boh', a_giorno: null }), { first: 0, last: 0 })
})

test('the helper output becomes events, an error, or "internal" when it is not understood', () => {
  const event = {
    title: 'Dentista',
    start: '2026-12-10 09:30',
    end: '2026-12-10 10:00',
    allDay: false,
    calendar: 'Personale'
  }
  assert.deepEqual(parseCalendarReading(JSON.stringify({ events: [event], total: 1, cut: false })), {
    events: [event],
    total: 1,
    cut: false
  })
  assert.deepEqual(parseCalendarReading('{"error":"denied"}\n'), { error: 'denied' })
  assert.deepEqual(parseCalendarReading('rumore\n{"error":"timeout"}'), { error: 'timeout' })
  assert.deepEqual(parseCalendarReading('non è json'), { error: 'internal' })
  assert.deepEqual(parseCalendarReading(''), { error: 'internal' })
})

test('the Calendar is offered only with the switch on, on a Mac, with a model that stays here and no web', () => {
  const settings = { ...defaultSettings(), calendarOn: true }
  const onMac = process.platform === 'darwin'
  assert.equal(calendarBlock(settings, 'llama3', undefined, false), onMac ? null : 'noUrl')
  if (!onMac) return
  assert.equal(calendarBlock({ ...settings, calendarOn: false }, 'llama3', undefined, false), 'off')
  assert.equal(calendarBlock(settings, 'glm-5:cloud', undefined, false), 'online')
  assert.equal(
    calendarBlock({ ...settings, ollamaUrl: 'http://example.com:11434' }, 'llama3', undefined, false),
    'online'
  )
  assert.equal(calendarBlock(settings, 'llama3', undefined, true), 'web')
})

test('an online model gets a note instead of the readings, a local one gets them', () => {
  const chat = [
    { role: 'tool', tool_name: 'leggi_calendario', content: 'Dentista alle 9' },
    { role: 'tool', tool_name: 'calcola', content: '4' }
  ]
  const online = withoutCalendar(chat, true, '[non inviato]')
  assert.deepEqual(
    online.map((message) => message.content),
    ['[non inviato]', '4']
  )
  assert.equal(withoutCalendar(chat, false, '[non inviato]'), chat)
})

test('an event that is not well formed is dropped, and the text is cut', () => {
  const reading = parseCalendarReading(
    JSON.stringify({
      events: [
        { title: 'x'.repeat(500), start: '2026-12-10', end: '2026-12-10', allDay: true },
        { title: 'senza date' },
        7
      ],
      total: 3
    })
  )
  assert.ok('events' in reading)
  if ('events' in reading) {
    assert.equal(reading.events.length, 1)
    assert.equal(reading.events[0].title.length, 160)
  }
})

test('the tool is in the list only when asked for', () => {
  const names = (calendar: boolean) => toolsFor(5, false, false, calendar).map((tool) => tool.function.name)
  assert.deepEqual(names(false), ['calcola'])
  assert.deepEqual(names(true), ['calcola', 'leggi_calendario'])
})

test('the tool shows a Monday to Sunday counted from a Wednesday, and the one-day default', () => {
  const tool = toolsFor(5, false, false, true).find((item) => item.function.name === 'leggi_calendario')
  assert.ok(tool)
  const text = `${tool.function.description} ${JSON.stringify(tool.function.parameters)}`
  assert.match(text, /un giorno solo/)
  assert.match(text, /la prossima settimana/)
  assert.match(text, /da_giorno 5 e a_giorno 11/)
  assert.match(text, /quando è libero/)
  assert.match(text, /mercoledì/)
  assert.match(text, /da_giorno -2/)
  assert.match(text, /a_giorno 11/)
  assert.match(text, /più vicini/)
  assert.match(text, /«libero»/)
  assert.match(text, /Non calcolarli tu/)
  assert.match(text, /tra le 8 e le 20/)
})

test('a reply that only read the Calendar is summed up by the Calendar label, in both languages', () => {
  const step = { id: '1', name: 'leggi_calendario' as const, label: it.calendar.label(3), detail: '' }
  assert.equal(stepsSummary([step], it.chat), 'Letto dal Calendario · 3 eventi')
  assert.equal(en.calendar.label(1), 'Read from the Calendar · 1 event')
  assert.equal(it.calendar.label(1), 'Letto dal Calendario · 1 evento')
})

test('a private address that does not answer in time is not the Mac permission', () => {
  assert.equal(calendarReadError('timeout', it.calendar.errors, 'win32'), it.calendar.errors.feedTimeout)
  assert.equal(calendarReadError('timeout', it.calendar.errors, 'darwin'), it.calendar.errors.timeout)
  assert.equal(calendarReadError('denied', en.calendar.errors, 'win32'), en.calendar.errors.denied)
  assert.notEqual(it.calendar.errors.feedTimeout, it.calendar.errors.timeout)
})

test('on a computer that is not a Mac, a private address is read with the same blocks', () => {
  const address = { ...defaultSettings(), calendarUrl: 'https://calendar.example/basic.ics' }
  assert.equal(calendarBlockFor('win32', address, 'llama3', undefined, false), null)
  assert.equal(calendarBlockFor('win32', defaultSettings(), 'llama3', undefined, false), 'noUrl')
  assert.equal(calendarBlockFor('win32', { ...address, calendarUrl: 'http://x' }, 'llama3', undefined, false), 'noUrl')
  assert.equal(calendarBlockFor('win32', address, 'glm-5:cloud', undefined, false), 'online')
  assert.equal(calendarBlockFor('win32', address, 'llama3', undefined, true), 'web')
  assert.equal(it.calendar.errors.noUrl.length > 0, true)
})

test('the Calendar switch is off to begin with', () => {
  assert.equal(defaultSettings().calendarOn, false)
})

test('a message about appointments is recognised in Italian and English, and only whole words', () => {
  for (const text of [
    'Cosa ho in agenda domani?',
    'il mio calendario',
    'ho appuntamenti?',
    'What is on my calendar',
    'any appointments today',
    'Quando sono libera domani?',
    'when am I free on Thursday',
    "when I'm free"
  ])
    assert.equal(mentionsCalendar(text), true, text)
  for (const text of [
    'Scrivimi una poesia',
    'calendarizza il progetto',
    'ordine del giorno',
    'sono libero di scegliere'
  ])
    assert.equal(mentionsCalendar(text), false, text)
})
