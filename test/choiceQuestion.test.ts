import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHOICE_OPTIONS_MAX, CHOICE_OPTION_MAX, CHOICE_QUESTION_MAX } from '../src/shared/limits'
import { choiceAnswer, choiceFrom, choiceFromArgs, choiceTurn } from '../src/shared/choiceQuestion'

test('a question needs words and two to four different choices, one line each', () => {
  assert.deepEqual(choiceFromArgs({ domanda: ' Che tono? ', scelte: ['Formale', 'Cordiale'] }), {
    question: 'Che tono?',
    options: ['Formale', 'Cordiale']
  })
  assert.ok('error' in choiceFromArgs({ scelte: ['A', 'B'] }))
  assert.ok('error' in choiceFromArgs({ domanda: 'Quale?', scelte: ['Sì', 'sì', ' '] }))
  assert.ok('error' in choiceFromArgs({ domanda: 'Quale?', scelte: 'A, B' }))
  const many = choiceFromArgs({ domanda: 'x'.repeat(500), scelte: ['1', '2', '3', '4', '5', 'y'.repeat(300)] })
  assert.ok(!('error' in many))
  if ('error' in many) return
  assert.equal(many.options.length, CHOICE_OPTIONS_MAX)
  assert.ok(many.question.length <= CHOICE_QUESTION_MAX)
  assert.ok(many.options.every((option) => option.length <= CHOICE_OPTION_MAX))
})

test('a stored question is kept only when well formed', () => {
  assert.deepEqual(choiceFrom({ question: 'Quale?', options: ['A', 'B', 7] }), {
    question: 'Quale?',
    options: ['A', 'B']
  })
  assert.equal(choiceFrom({ question: 'Quale?', options: ['A'] }), undefined)
  assert.equal(choiceFrom('Quale?'), undefined)
})

test('the model is told to wait on a card, to pick a default in an automation, and to list the choices in text', () => {
  const choice = { question: 'Che tono?', options: ['Formale', 'Cordiale'] }
  assert.match(choiceAnswer('card', choice), /aspetta/)
  assert.match(choiceAnswer('automation', choice), /«Formale»/)
  assert.match(choiceAnswer('text', choice), /elenco numerato/)
  assert.equal(choiceTurn(choice), 'Che tono? (Formale / Cordiale)')
})
