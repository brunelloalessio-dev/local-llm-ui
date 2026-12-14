import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recentPartStart, turnsFromSummary } from '../src/shared/summary'
import type { OllamaMessage } from '../src/shared/types'

const user = (content: string): OllamaMessage => ({ role: 'user', content })
const reply = (content: string): OllamaMessage => ({ role: 'assistant', content })
const tool = (content: string): OllamaMessage => ({ role: 'tool', content, tool_name: 'web_search' })

test('the last two requests stay whole, with what followed them', () => {
  const turns = [user('a'), reply('A'), user('b'), reply('B'), user('c'), tool('t'), reply('C'), user('d'), reply('D')]
  assert.equal(recentPartStart(turns), 4)
})

test('a short chat has nothing old to summarise', () => {
  assert.equal(recentPartStart([user('a'), reply('A'), user('b'), reply('B')]), null)
  assert.equal(recentPartStart([user('a')]), null)
})

test('an earlier summary alone is not summarised again', () => {
  const turns = [...turnsFromSummary('prima'), user('b'), reply('B'), user('c'), reply('C')]
  assert.equal(recentPartStart(turns), null)
  const more = [...turnsFromSummary('prima'), user('a'), reply('A'), user('b'), reply('B'), user('c'), reply('C')]
  assert.equal(recentPartStart(more), 4)
})

test('hidden messages do not count as requests', () => {
  const turns = [
    user('a'),
    reply('A'),
    user('b'),
    reply('B'),
    { ...user('nudge'), hidden: true },
    reply('B2'),
    user('c'),
    reply('C')
  ]
  assert.equal(recentPartStart(turns), 2)
})
