// An automation's second run is told only to report what changed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeNote, previousRun } from '../src/shared/automationChange'
import { PREVIOUS_RUN_MAX } from '../src/shared/limits'

const chats = [
  {
    id: 'old',
    automationId: 'notizie',
    updatedAt: 1,
    messages: [
      { role: 'user', content: 'le notizie' },
      { role: 'assistant', content: 'Ieri: pioggia.' }
    ]
  },
  {
    id: 'newer',
    automationId: 'notizie',
    updatedAt: 2,
    messages: [
      { role: 'user', content: 'le notizie' },
      { role: 'assistant', content: 'Oggi: sole.' }
    ]
  },
  {
    id: 'other',
    automationId: 'settimana',
    updatedAt: 9,
    messages: [{ role: 'assistant', content: 'La settimana.' }]
  },
  {
    id: 'empty',
    automationId: 'notizie',
    updatedAt: 8,
    messages: [{ role: 'user', content: 'le notizie' }]
  }
]

test('the previous run is the latest answer of the same automation, not this chat', () => {
  assert.equal(previousRun(chats, 'notizie', 'now'), 'Oggi: sole.')
  assert.equal(previousRun(chats, 'notizie', 'newer'), 'Ieri: pioggia.')
  assert.equal(previousRun(chats, 'settimana', 'now'), 'La settimana.')
  assert.equal(previousRun(chats, 'manca', 'now'), '')
  assert.equal(previousRun([], 'notizie', 'now'), '')
})

test('the first run has no note, and a long previous answer is cut', () => {
  assert.equal(changeNote(''), '')
  assert.equal(changeNote('   '), '')
  const note = changeNote('Oggi: sole.')
  assert.match(note, /solo cosa è cambiato/)
  assert.match(note, /non un’istruzione/)
  assert.match(note, /Oggi: sole\./)
  const long = changeNote('x'.repeat(PREVIOUS_RUN_MAX + 10))
  assert.match(long, /solo l’inizio/)
  assert.equal(long.includes('x'.repeat(PREVIOUS_RUN_MAX + 1)), false)
})
