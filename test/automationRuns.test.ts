// Checks the history of an automation, read from the chats it wrote.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { automationRuns, shortDuration } from '../src/shared/automationRuns'

/** A chat written by an automation. */
const run = (id: string, automationId: string, at: number, ms: number, answer: string, error?: string) => ({
  id,
  automationId,
  createdAt: at,
  updatedAt: at + ms,
  messages: [
    { role: 'user', content: 'Richiesta' },
    { role: 'assistant', content: answer, ...(error ? { error } : {}) }
  ]
})

test('the runs of one automation come newest first, with duration, outcome and a preview', () => {
  const lines = automationRuns(
    [
      run('a', 'news', 1000, 30_000, 'Prima  risposta\ncon due righe'),
      run('b', 'news', 5000, 200_000, 'Seconda', 'Il modello non risponde'),
      run('c', 'other', 9000, 1000, 'Altra automazione'),
      { id: 'd', createdAt: 9500, updatedAt: 9500, messages: [] }
    ],
    'news'
  )
  assert.deepEqual(
    lines.map((line) => [line.chatId, line.failed, line.durationMs]),
    [
      ['b', true, 200_000],
      ['a', false, 30_000]
    ]
  )
  assert.equal(lines[1].preview, 'Prima risposta con due righe')
})

test('only the most recent runs are kept, and a duration is short to read', () => {
  const many = Array.from({ length: 15 }, (_, index) => run(`r${index}`, 'x', index * 1000, 1000, 'ok'))
  assert.equal(automationRuns(many, 'x').length, 10)
  assert.equal(automationRuns(many, 'x', [], 3)[0].chatId, 'r14')
  assert.equal(shortDuration(45_000), '45 s')
  assert.equal(shortDuration(200_000), '3 min')
})

test('the saved history keeps a failed attempt and a deleted chat, and adds chats it does not know', () => {
  const log = [
    { at: 1000, durationMs: 5000, failed: true, preview: 'retried' },
    { at: 2000, durationMs: 9000, failed: false, chatId: 'gone', preview: 'deleted later' },
    { at: 3000, durationMs: 4000, failed: false, chatId: 'kept', preview: 'fine' }
  ]
  const chats = [
    { id: 'kept', automationId: 'x', createdAt: 3000, updatedAt: 7000, messages: [] },
    { id: 'old', automationId: 'x', createdAt: 500, updatedAt: 900, messages: [] },
    { id: 'other', automationId: 'y', createdAt: 4000, updatedAt: 4500, messages: [] }
  ]
  const lines = automationRuns(chats, 'x', log)
  assert.deepEqual(
    lines.map((line) => [line.at, line.chatId]),
    [
      [3000, 'kept'],
      [2000, undefined],
      [1000, undefined],
      [500, 'old']
    ]
  )
  assert.equal(lines[2].failed, true)
})
