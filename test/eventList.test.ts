// Checks a card with more than one event: which proposals join it, how the ticks travel, and that
// «Not now» or a switched-off Calendar never writes anything.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { EventOnMessage } from '../src/shared/calendarEvent'
import { eventPicksFrom, eventPicksText, eventsOf, joinCard, setEvents } from '../src/shared/eventList'
import { EVENTS_PER_CARD_MAX, MONTH_CLOSE_ROWS_MAX } from '../src/shared/limits'
import type { UiMessage } from '../src/shared/types'
import { decideEvent } from '../src/main/eventDecision'
import { createConversation, getConversation, loadStore, saveConversation, updateSettings } from '../src/main/store'

/** A proposed event, or reminder, called `title`. */
const proposed = (title: string, reminder = false): EventOnMessage => ({
  proposal: { title, start: '2026-12-18T10:00', end: '2026-12-18T11:00', allDay: false, ...(reminder && { reminder }) },
  state: 'proposed'
})

test('the first proposal makes the card, the next ones of the same kind join it', () => {
  const message: UiMessage = { id: 'a', role: 'assistant', content: '' }
  assert.equal(joinCard(message, false), 'new')
  setEvents(message, [proposed('Dentista')])
  assert.equal(message.moreEvents, undefined)
  assert.equal(joinCard(message, false), 'joins')
  assert.equal(joinCard(message, true), 'other-kind')
  setEvents(message, [...eventsOf(message), proposed('Palestra')])
  assert.equal(message.calendarEvent?.proposal.title, 'Dentista')
  assert.deepEqual(
    eventsOf(message)
      .slice(1)
      .map((event) => event.proposal.title),
    ['Palestra']
  )
  while (eventsOf(message).length < EVENTS_PER_CARD_MAX) setEvents(message, [...eventsOf(message), proposed('Altro')])
  assert.equal(joinCard(message, false), 'full')
})

test('the ticks travel as text and come back checked', () => {
  const text = eventPicksText([
    { index: 0, repeat: null },
    { index: 2, repeat: 'weekly' }
  ])
  assert.equal(text, '0:none,2:weekly')
  assert.deepEqual(eventPicksFrom(text, 3), [
    { index: 0, repeat: null },
    { index: 2, repeat: 'weekly' }
  ])
  // Places that do not exist, repeated ones and unknown repetitions are left out or read as none.
  assert.deepEqual(eventPicksFrom('0:never,0:daily,9:daily,-1:daily,x:daily', 2), [{ index: 0, repeat: null }])
  assert.equal(eventPicksFrom(undefined, 2), undefined)
  assert.deepEqual(eventPicksFrom('', 2), [])
})

test('a day picked by hand travels with its tick, and a page without one still reads', () => {
  const when = '20261224T0900/20261224T1000'
  const text = eventPicksText([
    { index: 0, repeat: null, when },
    { index: 1, repeat: 'weekly' }
  ])
  assert.deepEqual(eventPicksFrom(text, 2), [
    { index: 0, repeat: null, when },
    { index: 1, repeat: 'weekly' }
  ])
  // Every row of a full card fits with its own moment.
  const full = Array.from({ length: MONTH_CLOSE_ROWS_MAX }, (_, index) => ({ index, repeat: 'monthly' as const, when }))
  assert.equal(eventPicksFrom(eventPicksText(full), MONTH_CLOSE_ROWS_MAX)?.length, MONTH_CLOSE_ROWS_MAX)
})

test('a wrong moment writes nothing and leaves the card to decide', async () => {
  loadStore()
  updateSettings({ calendarWriteOn: true })
  const chat = createConversation()
  const answer: UiMessage = { id: 'r1', role: 'assistant', content: 'Ecco.' }
  setEvents(answer, [proposed('Dentista')])
  saveConversation({ ...getConversation(chat.id)!, messages: [answer] })
  const wrong = await decideEvent(chat.id, 'r1', 'aggiungi', false, '', {
    events: '0:none:20260230T1000/20260230T1100'
  })
  assert.equal(wrong.ok, false)
  assert.match(wrong.errore ?? '', /data/)
  assert.equal(eventsOf(getConversation(chat.id)!.messages[0])[0].state, 'proposed')
  updateSettings({ calendarWriteOn: false })
})

test('«Not now» drops every event, and a switched-off Calendar writes nothing', async () => {
  loadStore()
  updateSettings({ calendarWriteOn: false })
  const chat = createConversation()
  const answer: UiMessage = { id: 'r1', role: 'assistant', content: 'Ecco.' }
  setEvents(answer, [proposed('Dentista'), proposed('Palestra')])
  saveConversation({ ...getConversation(chat.id)!, messages: [answer] })
  const off = await decideEvent(chat.id, 'r1', 'aggiungi', false, '', { events: '0:none,1:none' })
  assert.equal(off.ok, false)
  assert.deepEqual(
    eventsOf(getConversation(chat.id)!.messages[0]).map((event) => event.state),
    ['proposed', 'proposed']
  )
  const locked = await decideEvent(chat.id, 'r1', 'aggiungi', true, 'serve il codice', { events: '0:none' })
  assert.deepEqual(locked, { ok: false, errore: 'serve il codice' })
  assert.equal((await decideEvent(chat.id, 'r1', 'no', true, '', {})).ok, true)
  assert.deepEqual(
    eventsOf(getConversation(chat.id)!.messages[0]).map((event) => event.state),
    ['dropped', 'dropped']
  )
})
