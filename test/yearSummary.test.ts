import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Conversation } from '../src/shared/types'
import { yearSummary } from '../src/shared/yearSummary'

const at = (month: number, day: number) => new Date(2026, month - 1, day, 12).getTime()
const chat = (patch: Partial<Conversation>, messages: Conversation['messages']): Conversation =>
  ({ id: 'c', title: 't', createdAt: at(3, 1), updatedAt: at(3, 1), messages, ...patch }) as Conversation
const user = (when: number) => ({ id: 'u', role: 'user' as const, content: 'ciao', at: when })
const reply = (when: number, model: string) => ({
  id: 'a',
  role: 'assistant' as const,
  content: 'ok',
  at: when,
  modello: model
})

test('counts chats, messages, answers, the busiest day and the favourite model of the year', () => {
  const list = [
    chat({ createdAt: at(3, 1) }, [user(at(3, 1)), reply(at(3, 1), 'a'), user(at(3, 1)), reply(at(3, 1), 'a')]),
    chat({ createdAt: at(5, 2) }, [user(at(5, 2)), reply(at(5, 2), 'b')]),
    chat({ createdAt: at(6, 2), automatic: true }, [reply(at(6, 2), 'b')]),
    chat({ createdAt: new Date(2025, 5, 1).getTime() }, [user(new Date(2025, 5, 1).getTime())])
  ]
  const result = yearSummary(list, 2026, 30)
  assert.deepEqual(
    [result.chats, result.automatic, result.sent, result.answers, result.topModel, result.keptDays],
    [2, 1, 3, 4, 'a', 30]
  )
  assert.deepEqual(result.busiest, { day: '2026-03-01', count: 2 })
})

test('an empty year has no busiest day and no model; temporary chats and errors do not count', () => {
  const result = yearSummary(
    [chat({ temporary: true }, [user(at(1, 1))]), chat({}, [{ ...reply(at(1, 1), 'a'), error: 'x' }])],
    2026,
    0
  )
  assert.deepEqual([result.sent, result.answers, result.busiest, result.topModel], [0, 0, null, null])
})
