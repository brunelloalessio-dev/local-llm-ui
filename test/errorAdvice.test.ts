// Checks how an error under an answer is recognised, in both languages, and which buttons it gets;
// and the «check again» line the model reads.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { errorActions, errorKind } from '../src/shared/errorAdvice'
import { TESTI } from '../src/shared/lingue/index'
import { receivedRewrite, rewriteNote } from '../src/shared/rewrite'

test('the errors of the computer are recognised in Italian and in English', () => {
  for (const language of ['it', 'en'] as const) {
    const errors = TESTI[language].errors
    assert.equal(errorKind(errors.ollamaCheckUrl), 'offline', language)
    assert.equal(errorKind(errors.ollamaTimeout), 'timeout', language)
    assert.equal(errorKind(errors.notEnoughMemory), 'memory', language)
    assert.equal(errorKind(errors.modelMissing), 'model', language)
    assert.equal(errorKind(errors.modelNotInstalled('qwen')), 'model', language)
    assert.equal(errorKind(errors.noReply), 'empty', language)
  }
  assert.equal(
    errorKind('Ollama ha risposto con un errore (500): the input length exceeds the context length'),
    'context'
  )
  assert.equal(errorKind('Qualcosa di strano'), 'other')
})

test('the buttons leave out the settings where they cannot open, and «retry» on a paused answer', () => {
  assert.deepEqual(errorActions('offline', { canFix: true, paused: false }), ['settings', 'retry'])
  assert.deepEqual(errorActions('offline', { canFix: false, paused: false }), ['retry'])
  assert.deepEqual(errorActions('timeout', { canFix: true, paused: true }), ['newChat'])
  assert.deepEqual(errorActions('context', { canFix: false, paused: false }), ['compact', 'newChat'])
})

test('«check again» is a known rewrite and asks for a closing line', () => {
  const rewrite = receivedRewrite({ kind: 'check', previous: 'Mancano 13 giorni.' })
  assert.deepEqual(rewrite, { kind: 'check', previous: 'Mancano 13 giorni.' })
  const note = rewriteNote({ kind: 'check', previous: 'Mancano 13 giorni.' })
  assert.match(note, /Mancano 13 giorni\./)
  assert.match(note, /Controllo:/)
})
