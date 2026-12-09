// Tidying the note: only changes the program can check reach the user.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyNoteChange, noteLines, parseNoteChanges } from '../src/shared/noteCleanup'

const lines = ['Vivo a Torino', 'Ho due figli', 'Abito a Torino', 'Lavoro in cucina']

test('a merge and a removal are read, even inside a code fence', () => {
  const raw = '```json\n[{"togli":[1,3],"scrivi":"Abito a Torino"},{"togli":[4]}]\n```'
  assert.deepEqual(parseNoteChanges(raw, lines), [
    { remove: ['Vivo a Torino', 'Abito a Torino'], write: 'Abito a Torino' },
    { remove: ['Lavoro in cucina'], write: '' }
  ])
})

test('wrong numbers, repeated lines, merges with nothing written and long lines are dropped', () => {
  const raw = JSON.stringify([
    { togli: [9], scrivi: 'x' },
    { togli: [1, 2] },
    { togli: [1], scrivi: 'a'.repeat(400) },
    { togli: [2] },
    { togli: [2] },
    { togli: [0] },
    'no'
  ])
  assert.deepEqual(parseNoteChanges(raw, lines), [{ remove: ['Ho due figli'], write: '' }])
})

test('an answer that is not a list gives nothing', () => {
  assert.deepEqual(parseNoteChanges('niente da fare', lines), [])
  assert.deepEqual(parseNoteChanges('[{"togli":', lines), [])
})

test('a change is applied where the first line was, and is refused if the note has moved on', () => {
  const note = lines.join('\n')
  const change = { remove: ['Vivo a Torino', 'Abito a Torino'], write: 'Abito a Torino' }
  assert.equal(applyNoteChange(note, change), 'Abito a Torino\nHo due figli\nLavoro in cucina')
  assert.equal(applyNoteChange('Ho due figli', change), null)
  assert.equal(
    applyNoteChange(note, { remove: ['Ho due figli'], write: '' }),
    'Vivo a Torino\nAbito a Torino\nLavoro in cucina'
  )
  assert.deepEqual(noteLines(' a \n\n b '), ['a', 'b'])
})

test('two identical lines can be merged into one', () => {
  const change = { remove: ['a', 'a'], write: 'a' }
  assert.equal(applyNoteChange('a\nb\na', change), 'a\nb')
})
