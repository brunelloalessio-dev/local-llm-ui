// Checks the reducer of the message box: each action changes only its own part of the state.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { composerReducer, EMPTY } from '../src/renderer/src/app/useComposer'

const doc = { nome: 'a.txt', testo: 'ciao' }

test('an action changes only its own field', () => {
  const next = composerReducer(EMPTY, { type: 'draft', value: 'Ciao' })
  assert.equal(next.draft, 'Ciao')
  assert.deepEqual({ ...next, draft: '' }, EMPTY)
  assert.equal(composerReducer(EMPTY, { type: 'hint', value: 'x' }).hint, 'x')
  assert.equal(composerReducer(EMPTY, { type: 'waiting', value: true }).waiting, true)
  assert.equal(composerReducer(EMPTY, { type: 'search', value: 'tasse' }).pendingSearch, 'tasse')
  assert.deepEqual(composerReducer(EMPTY, { type: 'photo', value: ['data:a'] }).photo, ['data:a'])
  assert.deepEqual(composerReducer(EMPTY, { type: 'documents', value: [doc] }).documents, [doc])
})

test('fill sets text and attachments together and leaves the rest alone', () => {
  const before = { ...EMPTY, hint: 'avviso', waiting: true, pendingSearch: 'x' }
  const next = composerReducer(before, { type: 'fill', draft: 'testo', photo: ['p'], documents: [doc] })
  assert.deepEqual(next, { ...before, draft: 'testo', photo: ['p'], documents: [doc] })
})

test('fill with nothing empties the message, as clear does', () => {
  const full = composerReducer(EMPTY, { type: 'fill', draft: 'testo', photo: ['p'], documents: [doc] })
  const next = composerReducer(full, { type: 'fill', draft: '', photo: [], documents: [] })
  assert.deepEqual(next, EMPTY)
})

test('the previous state is never changed in place', () => {
  const before = structuredClone(EMPTY)
  composerReducer(EMPTY, { type: 'draft', value: 'x' })
  assert.deepEqual(EMPTY, before)
})

test('a procedure is chosen alone, put back by fill, and cleared by an empty fill', () => {
  const chosen = { id: 'p1', nome: 'Chiusura' }
  const picked = composerReducer(EMPTY, { type: 'procedure', value: chosen })
  assert.deepEqual(picked.procedure, chosen)
  assert.deepEqual({ ...picked, procedure: null }, EMPTY)
  const refilled = composerReducer(EMPTY, { type: 'fill', draft: 'x', photo: [], documents: [], procedure: chosen })
  assert.deepEqual(refilled.procedure, chosen)
  assert.equal(composerReducer(picked, { type: 'fill', draft: '', photo: [], documents: [] }).procedure, null)
})

test('append keeps what was written and puts the new line under it', () => {
  const written = composerReducer(EMPTY, { type: 'draft', value: 'Ciao  \n' })
  assert.equal(composerReducer(written, { type: 'append', text: 'Come stai?' }).draft, 'Ciao\nCome stai?')
  assert.equal(composerReducer(EMPTY, { type: 'append', text: 'Come stai?' }).draft, 'Come stai?')
})
