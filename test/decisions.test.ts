// Checks «What I decided so far» (reading what the model writes, the copy, the saved shape) and the
// notes of a repository in the coding prompt.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decisionsText, parseDecisions, savedDecisions } from '../src/shared/decisions'
import { codingPrompt } from '../src/main/reply/codingTurn'

test('the three lists are read, also with bold headers, numbers and «none»', () => {
  const raw = [
    'Ecco:',
    '**DECISIONI:**',
    '- Usiamo Postgres',
    '1. Niente Docker',
    'DA FARE:',
    '- nessuna',
    '- Nessuna azione da fare.',
    'Facts:',
    '• Budget 500 €',
    ''
  ].join('\n')
  const read = parseDecisions(raw, 7)
  assert.deepEqual(read, { at: 7, decisions: ['Usiamo Postgres', 'Niente Docker'], todos: [], facts: ['Budget 500 €'] })
  assert.equal(parseDecisions('Non ho trovato niente.', 1), null)
})

test('what comes from disk is checked, and the copy leaves out empty lists', () => {
  assert.equal(savedDecisions({ decisions: [] }), undefined)
  const saved = savedDecisions({ at: 1, decisions: ['A', 3, ''], todos: 'x', facts: ['B'] })
  assert.deepEqual(saved, { at: 1, decisions: ['A'], todos: [], facts: ['B'] })
  const text = decisionsText(saved!, { decisions: 'Decisioni', todos: 'Da fare', facts: 'Fatti' })
  assert.equal(text, 'Decisioni\n- A\n\nFatti\n- B')
})

test('the notes of a repository reach the coding prompt, and no notes add nothing', () => {
  assert.match(codingPrompt('app', false, 'Commit in inglese.'), /Note della repo[^\n]*\nCommit in inglese\./)
  assert.doesNotMatch(codingPrompt('app'), /Note della repo,/)
})

test('an empty list is dropped, a real item that starts with «no» is kept', () => {
  const raw =
    'FATTI:\n- Nessun fatto emerso.\n- No action on the invoice until Monday\nDECISIONI:\n- Nessuna decisione presa.'
  const read = parseDecisions(raw, 1)
  assert.deepEqual(read?.facts, ['No action on the invoice until Monday'])
  assert.deepEqual(read?.decisions, [])
})
