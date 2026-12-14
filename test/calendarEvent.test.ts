// The event the model proposes for the Calendar: how its call is read, when the tool is offered,
// and that nothing is written until the user presses «Add» (these tests never reach the real Calendar).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  alertMinutes,
  alertOf,
  eventFromArgs,
  parseCreation,
  reminderFromArgs,
  EVENT_TOOL,
  REMINDER_TOOL
} from '../src/shared/calendarEvent'
import { icsForEvent } from '../src/shared/ics'
import { EVENT_TITLE_MAX } from '../src/shared/limits'
import { toolsFor } from '../src/main/ollama'
import { createService } from '../src/main/service'
import { calendarWriteOn } from '../src/main/reply/calendarCall'
import { defaultSettings } from '../src/main/storage/settings'
import { createConversation, getConversation, loadStore, saveConversation } from '../src/main/store'

loadStore()

test('a timed event gets the asked duration, or an hour', () => {
  assert.deepEqual(eventFromArgs({ titolo: ' Dentista ', inizio: '2026-12-10 09:30', durata_minuti: 45 }), {
    proposal: { title: 'Dentista', start: '2026-12-10 09:30', end: '2026-12-10 10:15', allDay: false }
  })
  const hour = eventFromArgs({ titolo: 'A', inizio: '2026-12-10 23:30', luogo: 'Via Roma', note: 'Porta la tessera' })
  assert.deepEqual(hour, {
    proposal: {
      title: 'A',
      start: '2026-12-10 23:30',
      end: '2026-12-11 00:30',
      allDay: false,
      location: 'Via Roma',
      notes: 'Porta la tessera'
    }
  })
})

test('a day without a time, or tutto_il_giorno, is an all-day event', () => {
  assert.deepEqual(eventFromArgs({ titolo: 'Ferie', inizio: '2026-12-24', fine: '2026-12-26' }), {
    proposal: { title: 'Ferie', start: '2026-12-24', end: '2026-12-26', allDay: true }
  })
  assert.deepEqual(eventFromArgs({ titolo: 'Festa', inizio: '2026-12-25 10:00', tutto_il_giorno: true }), {
    proposal: { title: 'Festa', start: '2026-12-25', end: '2026-12-25', allDay: true }
  })
})

test('what cannot be an event comes back as a reason for the model', () => {
  const reason = (args: Record<string, unknown>) => 'errore' in eventFromArgs(args)
  assert.equal(reason({ inizio: '2026-12-10 09:00' }), true)
  assert.equal(reason({ titolo: 'A' }), true)
  assert.equal(reason({ titolo: 'A', inizio: '2026-02-30 09:00' }), true)
  assert.equal(reason({ titolo: 'A', inizio: '2026-12-10 25:00' }), true)
  assert.equal(reason({ titolo: 'A', inizio: 'domani alle 9' }), true)
  assert.equal(reason({ titolo: 'A', inizio: '2026-12-10 09:00', fine: '2026-12-10 08:00' }), true)
  assert.equal(reason({ titolo: 'A', inizio: '2026-12-10 09:00', fine: '2026-12-12 09:00' }), true)
  assert.equal(reason({ titolo: 'A', inizio: '2026-12-10', fine: '2026-12-09' }), true)
})

test('a long title is cut', () => {
  const result = eventFromArgs({ titolo: 'x'.repeat(500), inizio: '2026-12-10 09:00' })
  assert.ok('proposal' in result && result.proposal.title.length === EVENT_TITLE_MAX)
})

test('the helper answer becomes a calendar name, an error, or "internal"', () => {
  assert.deepEqual(parseCreation('{"ok":true,"calendar":"Personale"}\n'), { ok: true, calendar: 'Personale' })
  assert.deepEqual(parseCreation('{"error":"no-calendar"}'), { error: 'no-calendar' })
  assert.deepEqual(parseCreation('rumore'), { error: 'internal' })
})

test('the event tool is offered only when asked for, and the switch needs the reading switch', () => {
  const names = (events: boolean) => toolsFor(5, true, true, false, events).map((tool) => tool.function.name)
  assert.equal(names(false).includes(EVENT_TOOL), false)
  assert.equal(names(true).includes(EVENT_TOOL), true)
  assert.equal(defaultSettings().calendarWriteOn, false)
  assert.equal(calendarWriteOn({ ...defaultSettings(), calendarWriteOn: true }, 'darwin'), false)
  assert.equal(calendarWriteOn({ ...defaultSettings(), calendarOn: true }, 'darwin'), false)
  assert.equal(calendarWriteOn({ ...defaultSettings(), calendarOn: true, calendarWriteOn: true }, 'darwin'), true)
  assert.equal(calendarWriteOn({ ...defaultSettings(), calendarWriteOn: true }, 'win32'), true)
})

test('«Non ora» drops the card, and «Aggiungi» with the switch off writes nothing', async () => {
  const service = createService(() => {})
  const chat = createConversation({})
  const proposal = { title: 'Dentista', start: '2026-12-10 09:30', end: '2026-12-10 10:30', allDay: false }
  chat.messages.push(
    { id: 'e1', role: 'assistant', content: 'Ecco', calendarEvent: { state: 'proposed', proposal } },
    { id: 'e2', role: 'assistant', content: 'Ecco', calendarEvent: { state: 'proposed', proposal } }
  )
  saveConversation(chat)
  const answer = (id: string, scelta: string) =>
    service.decidiEvento({ conversationId: chat.id, messageId: id, scelta }, { remoto: false }) as Promise<{
      ok: boolean
    }>
  assert.equal((await answer('e1', 'aggiungi')).ok, false)
  assert.equal(getConversation(chat.id)?.messages[0].calendarEvent?.state, 'proposed')
  assert.equal((await answer('e2', 'no')).ok, true)
  assert.equal(getConversation(chat.id)?.messages[1].calendarEvent?.state, 'dropped')
  assert.equal((await answer('nope', 'no')).ok, false)
})

test('a reminder is due at a moment or on a day, and bad input comes back as a reason', () => {
  assert.deepEqual(reminderFromArgs({ titolo: ' Chiamare Marco ', quando: '2026-12-10 15:00' }), {
    proposal: {
      title: 'Chiamare Marco',
      start: '2026-12-10 15:00',
      end: '2026-12-10 15:00',
      allDay: false,
      reminder: true
    }
  })
  assert.deepEqual(reminderFromArgs({ titolo: 'Bolletta', quando: '2026-12-31', note: 'IBAN nel cassetto' }), {
    proposal: {
      title: 'Bolletta',
      start: '2026-12-31',
      end: '2026-12-31',
      allDay: true,
      notes: 'IBAN nel cassetto',
      reminder: true
    }
  })
  assert.ok('errore' in reminderFromArgs({ quando: '2026-12-10' }))
  assert.ok('errore' in reminderFromArgs({ titolo: 'A' }))
  assert.ok('errore' in reminderFromArgs({ titolo: 'A', quando: '2026-02-30' }))
})

test('the reminder tool is offered together with the event tool, never alone', () => {
  const names = (events: boolean) => toolsFor(5, false, true, false, events).map((tool) => tool.function.name)
  assert.equal(names(false).includes(REMINDER_TOOL), false)
  assert.equal(names(true).includes(REMINDER_TOOL), true)
})

test('a repetition the model asks for is kept, and the file carries it', () => {
  const made = reminderFromArgs({ titolo: 'Spazzatura', quando: '2026-12-14 20:00', ripeti: 'ogni_settimana' })
  assert.ok('proposal' in made)
  assert.equal(made.proposal.repeat, 'weekly')
  assert.match(icsForEvent(made.proposal), /RRULE:FREQ=WEEKLY/)
  const once = eventFromArgs({ titolo: 'Dentista', inizio: '2026-12-14 09:00', ripeti: 'boh' })
  assert.ok('proposal' in once)
  assert.equal(once.proposal.repeat, undefined)
})

test('an alert the model asks for is kept, an all-day event only warns the day before, and the file carries it', () => {
  const timed = eventFromArgs({ titolo: 'Dentista', inizio: '2026-12-18 10:00', avviso: 'giorno_prima' })
  assert.ok('proposal' in timed)
  assert.equal(timed.proposal.alert, 1440)
  assert.equal(alertMinutes(timed.proposal), 1440)
  assert.match(icsForEvent(timed.proposal), /BEGIN:VALARM[\s\S]*TRIGGER:-PT1440M[\s\S]*END:VALARM/)

  const allDay = eventFromArgs({ titolo: 'Ferie', inizio: '2026-12-18', avviso: '15_minuti' })
  assert.ok('proposal' in allDay)
  assert.equal(allDay.proposal.alert, undefined)
  const dayBefore = eventFromArgs({ titolo: 'Ferie', inizio: '2026-12-18', avviso: 'giorno_prima' })
  assert.ok('proposal' in dayBefore)
  // Nine in the morning of the day before, as the Calendar does by itself.
  assert.equal(alertMinutes(dayBefore.proposal), 900)

  const none = eventFromArgs({ titolo: 'Dentista', inizio: '2026-12-18 10:00', avviso: 'subito' })
  assert.ok('proposal' in none)
  assert.equal(none.proposal.alert, undefined)
  assert.doesNotMatch(icsForEvent(none.proposal), /VALARM/)
  assert.equal(alertOf('60'), 60)
  assert.equal(alertOf('none'), undefined)
})

test('a lone carriage return in the notes cannot start a new line of the calendar file', () => {
  const made = eventFromArgs({
    titolo: 'Dentista',
    inizio: '2026-12-18 10:00',
    note: 'prima\rEND:VEVENT\r\nBEGIN:VEVENT'
  })
  assert.ok('proposal' in made)
  const lines = icsForEvent(made.proposal).split('\r\n')
  assert.equal(lines.filter((line) => line === 'END:VEVENT').length, 1)
})
