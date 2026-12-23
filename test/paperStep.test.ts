// Which photo a message is about, and what stays when its answer is written again.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { askedKind } from '../src/main/reply/paperStep'
import { cardsOfBefore, noteCards } from '../src/main/storage/cardsTakenBack'
import { exerciseForModel } from '../src/shared/exercise'
import type { UiMessage } from '../src/shared/types'

test('«Cosa mi è arrivato?» looks at the photo first, whatever is written beside it', () => {
  assert.equal(askedKind('Cosa mi è arrivato? Cosa c’è scritto?'), undefined)
  assert.equal(askedKind('Cosa mi è arrivato? Cosa preparo con questo?'), undefined)
  assert.equal(askedKind('Trasforma in tabella'), 'table')
  assert.equal(askedKind('Aiutami ma non dirmelo'), 'exercise')
  assert.equal(askedKind('Cosa cucino con questo?'), 'fridge')
  assert.equal(askedKind('Traduci il menu'), 'sign')
  assert.equal(askedKind('Traduci il menu in francese'), undefined)
})

test('the exercise and the list of a fridge come back when the answer is written again', () => {
  const exercise = { text: '3x = 15', hints: ['Dividi.'], result: 'x = 5', values: [5], sure: true }
  const listProposal = { list: 'Spesa', items: ['pane'], state: 'added' as const }
  const answer = { id: 'a', role: 'assistant', content: '', exercise, listProposal } as UiMessage
  noteCards('chat', 'Aiutami ma non dirmelo', [answer], 'foto')
  const before = cardsOfBefore('chat', 'Aiutami ma non dirmelo', 'foto')
  assert.deepEqual([before.exercise, before.listProposal], [exercise, listProposal])
  // ! What the model reads of it asks to keep the secret, and does not hold it.
  assert.match(exerciseForModel(exercise), /non scrivere il risultato/)
  assert.doesNotMatch(exerciseForModel(exercise), /x = 5/)
})
