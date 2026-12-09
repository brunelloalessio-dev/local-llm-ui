// The Reminders reading: the filter the model asks for, what the helper returns, and when the tool is offered.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { REMINDERS_TOOL, mentionsReminders, parseRemindersReading, remindersFilter } from '../src/shared/reminders'
import { withoutCalendar } from '../src/shared/calendar'
import { stepsSummary } from '../src/shared/workSummary'
import { it } from '../src/shared/lingue/it'
import { en } from '../src/shared/lingue/en'
import { systemPrompt } from '../src/main/prompts'
import { toolsFor } from '../src/main/ollama'
import { remindersBlock } from '../src/main/reply/remindersCall'
import { defaultSettings } from '../src/main/storage/settings'

test('the filter defaults to today and knows the other two', () => {
  assert.equal(remindersFilter({}), 'today')
  assert.equal(remindersFilter({ quando: 'oggi' }), 'today')
  assert.equal(remindersFilter({ quando: 'in_ritardo' }), 'late')
  assert.equal(remindersFilter({ quando: 'settimana' }), 'week')
  assert.equal(remindersFilter({ quando: 7 }), 'today')
})

test('a reminder that is not well formed is dropped, and the text is cut', () => {
  const reading = parseRemindersReading(
    JSON.stringify({
      items: [{ title: 'x'.repeat(500), due: '2026-12-10', list: 'Casa', late: true }, { due: '2026-12-10' }, 7],
      total: 3
    })
  )
  assert.ok('items' in reading)
  if ('items' in reading) {
    assert.equal(reading.items.length, 1)
    assert.equal(reading.items[0].title.length, 160)
    assert.equal(reading.items[0].late, true)
    assert.equal(reading.total, 3)
  }
  assert.deepEqual(parseRemindersReading('{"error":"denied"}'), { error: 'denied' })
  assert.deepEqual(parseRemindersReading('boh'), { error: 'internal' })
})

test('the tool is offered only when asked for, and only with the switch, a Mac and a local model without web', () => {
  const names = (reminders: boolean) =>
    toolsFor(5, false, false, false, false, reminders).map((tool) => tool.function.name)
  assert.deepEqual(names(false), ['calcola'])
  assert.deepEqual(names(true), ['calcola', REMINDERS_TOOL])
  const on = { ...defaultSettings(), remindersOn: true }
  assert.equal(defaultSettings().remindersOn, false)
  assert.equal(
    remindersBlock(defaultSettings(), 'llama3', undefined, false),
    process.platform === 'darwin' ? 'off' : 'notHere'
  )
  assert.equal(remindersBlock(on, 'llama3', undefined, false), process.platform === 'darwin' ? null : 'notHere')
  assert.equal(
    remindersBlock(on, 'glm-5:cloud', undefined, false),
    process.platform === 'darwin' ? 'online' : 'notHere'
  )
  assert.equal(remindersBlock(on, 'llama3', undefined, true), process.platform === 'darwin' ? 'web' : 'notHere')
})

test('an online model gets a note instead of the readings of the reminders too', () => {
  const chat = [{ role: 'tool', tool_name: REMINDERS_TOOL, content: 'Chiamare Marco' }]
  assert.equal(withoutCalendar(chat, true, '[non inviato]')[0].content, '[non inviato]')
  assert.equal(withoutCalendar(chat, false, '[non inviato]'), chat)
})

test('a reply that only read the reminders is summed up by their label, in both languages', () => {
  const step = { id: '1', name: 'leggi_promemoria' as const, label: it.reminders.label(2), detail: '' }
  assert.equal(stepsSummary([step], it.chat), 'Letto dai Promemoria · 2 voci')
  assert.equal(en.reminders.label(1), 'Read from Reminders · 1 item')
})

test('the prompt tells the model about the tool, the same in every request', () => {
  const line = (text: string): string => text.split('\n\n').find((part) => part.includes('leggi_promemoria')) ?? ''
  assert.match(line(systemPrompt('chat', true)), /Leggi i promemoria/)
  assert.equal(line(systemPrompt('chat', true)), line(systemPrompt('chat', false)))
  assert.doesNotMatch(systemPrompt('digest', true), /leggi_promemoria/)
})

test('a message about reminders is recognised in Italian and English, and only whole words', () => {
  for (const text of ['Quali promemoria ho oggi?', 'my reminders', 'la mia lista to-do', 'cose da fare'])
    assert.equal(mentionsReminders(text), true, text)
  for (const text of ['Scrivimi una poesia', 'remindersx']) assert.equal(mentionsReminders(text), false, text)
})
