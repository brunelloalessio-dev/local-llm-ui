import assert from 'node:assert/strict'
import { test } from 'node:test'
import { todayLines, todayResults } from '../src/shared/today'
import type { Conversation } from '../src/shared/types'
import type { WeekItem } from '../src/shared/week'

const now = new Date(2026, 11, 16, 10)

/** A chat an automation made at a time, ending with the given answer. */
const chat = (id: string, createdAt: Date, content: string, error?: boolean) =>
  ({
    id,
    title: id,
    automationId: 'a',
    createdAt: createdAt.getTime(),
    messages: [{ id: 'm', role: 'assistant', content, ...(error ? { error: 'x' } : {}) }]
  }) as unknown as Conversation

test('the results are today’s automations that ended well, newest first', () => {
  const chats = [
    chat('early', new Date(2026, 11, 16, 7), 'ok'),
    chat('late', new Date(2026, 11, 16, 9), 'ok'),
    chat('yesterday', new Date(2026, 11, 15, 9), 'ok'),
    chat('failed', new Date(2026, 11, 16, 9), 'no', true),
    chat('writing', new Date(2026, 11, 16, 9), 'half')
  ]
  assert.deepEqual(
    todayResults(chats, now, 'writing').map((result) => result.id),
    ['late', 'early']
  )
})

test('appointments come first, then reminders, then results, only of today', () => {
  const item = (day: string, kind: WeekItem['kind'], title: string): WeekItem => ({
    day,
    kind,
    title,
    time: '',
    allDay: false,
    place: ''
  })
  const items = [
    item('2026-12-16', 'reminder', 'Bolletta'),
    item('2026-12-16', 'event', 'Dentista'),
    item('2026-12-17', 'event', 'Domani')
  ]
  assert.deepEqual(
    todayLines(items, [{ id: 'c', title: 'Notizie' }], now).map((line) => line.title),
    ['Dentista', 'Bolletta', 'Notizie']
  )
})
