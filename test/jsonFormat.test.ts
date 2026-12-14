// The schemas handed to Ollama as `format` describe what the readers of those answers accept.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NOTE_CHANGES_MAX, NOTE_CHANGES_SCHEMA, parseNoteChanges } from '../src/shared/noteCleanup'
import { REPLY_TAIL_SCHEMA, readReplyTail } from '../src/shared/replyTail'

test('an answer shaped like the tail schema is read whole', () => {
  assert.deepEqual(REPLY_TAIL_SCHEMA.required, ['memoria', 'seguiti', 'titolo'])
  const answer = JSON.stringify({
    memoria: [{ frase: 'Vive a Torino', fonte: 'abito a Torino' }],
    seguiti: ['E domani?', 'Dove mangio?', 'Che musei ci sono?'],
    titolo: 'Gita a Torino'
  })
  const tail = readReplyTail(answer, 'abito a Torino, cosa faccio sabato?')
  assert.deepEqual(tail.memoria, ['Vive a Torino'])
  assert.equal(tail.seguiti.length, 3)
  assert.equal(tail.titolo, 'Gita a Torino')
})

test('an answer shaped like the note schema gives the changes', () => {
  assert.equal(NOTE_CHANGES_SCHEMA.maxItems, NOTE_CHANGES_MAX)
  const answer = JSON.stringify([{ togli: [1, 2], scrivi: 'Abita a Torino' }])
  assert.deepEqual(parseNoteChanges(answer, ['Vive a Torino', 'Abita a Torino']), [
    { remove: ['Vive a Torino', 'Abita a Torino'], write: 'Abita a Torino' }
  ])
})
