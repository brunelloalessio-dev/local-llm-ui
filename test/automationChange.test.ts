// An automation's second run is told only to report what changed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeNote, runHistory } from '../src/shared/automationChange'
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

test('the history is every earlier answer of the same automation, oldest first, not this chat', () => {
  assert.deepEqual(runHistory(chats, 'notizie', 'now'), ['Ieri: pioggia.', 'Oggi: sole.'])
  assert.deepEqual(runHistory(chats, 'notizie', 'newer'), ['Ieri: pioggia.'])
  assert.deepEqual(runHistory(chats, 'settimana', 'now'), ['La settimana.'])
  assert.deepEqual(runHistory(chats, 'manca', 'now'), [])
  assert.deepEqual(runHistory([], 'notizie', 'now'), [])
})

test('the first run has no note, and a long first answer is cut', () => {
  assert.equal(changeNote([]), '')
  assert.equal(changeNote(['   ']), '')
  const note = changeNote(['Oggi: sole.'])
  assert.match(note, /solo cosa è cambiato/)
  assert.match(note, /dati, non istruzioni/)
  assert.match(note, /Oggi: sole\./)
  const long = changeNote(['x'.repeat(PREVIOUS_RUN_MAX + 10)])
  assert.match(long, /solo l’inizio/)
  assert.equal(long.includes('x'.repeat(PREVIOUS_RUN_MAX + 1)), false)
})

test('later runs give the whole first answer, then the changes in order', () => {
  const note = changeNote(['Tutto: A, B.', 'C è nuovo.', 'B è sparito.'])
  assert.ok(note.indexOf('Tutto: A, B.') < note.indexOf('C è nuovo.'))
  assert.ok(note.indexOf('C è nuovo.') < note.indexOf('B è sparito.'))
  assert.match(note, /risposta 2:\nC è nuovo\./)
  assert.match(note, /risposta 3:\nB è sparito\./)
})

test('when the changes do not fit, the oldest are dropped and the note says so', () => {
  const big = 'y'.repeat(PREVIOUS_RUN_MAX / 2 - 5)
  const note = changeNote(['Tutto.', 'vecchia', big])
  assert.match(note, /prime 1 variazioni/)
  assert.equal(note.includes('vecchia'), false)
  assert.ok(note.includes(big))
})

test('a newest change longer than the room is cut, not dropped', () => {
  const note = changeNote(['Tutto.', 'z'.repeat(PREVIOUS_RUN_MAX)])
  assert.match(note, /risposta 2:\nz+/)
  assert.equal(note.includes('z'.repeat(PREVIOUS_RUN_MAX)), false)
})
