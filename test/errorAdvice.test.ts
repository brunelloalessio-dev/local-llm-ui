// Checks how an error under an answer is recognised, in both languages, and which buttons it gets;
// and the «check again» line the model reads.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { errorActions, errorKind, failuresInARow, lastRequestKind, requestKind } from '../src/shared/errorAdvice'
import { LINGUE, TESTI } from '../src/shared/lingue/index'
import { receivedRewrite, rewriteNote } from '../src/shared/rewrite'

test('a server whose model has a small context is told apart from a chat that grew too long', () => {
  for (const language of LINGUE) assert.equal(errorKind(TESTI[language].errors.serverContext), 'serverContext')
  assert.equal(errorKind('context length exceeded'), 'context')
})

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

test('errors in a row count only for the model of the chat, and stop at a good answer', () => {
  const failed = (modello: string, error = 'Tempo scaduto') => ({ role: 'assistant', error, modello })
  const fine = { role: 'assistant', modello: 'm' }
  const user = { role: 'user' }
  assert.equal(failuresInARow([fine, user, failed('m'), user, failed('m')], 'm'), 2)
  assert.equal(failuresInARow([failed('m'), user, fine], 'm'), 0)
  assert.equal(failuresInARow([failed('altro'), user, failed('m')], 'm'), 1)
  assert.equal(failuresInARow([], 'm'), 0)
})

test('a kind of request that failed before with the same model is named', async () => {
  const { sameKindFailedBefore } = await import('../src/shared/errorAdvice')
  const photo = { role: 'user', images: ['x'] }
  const fail = { role: 'assistant', error: 'timeout', modello: 'm' }
  assert.equal(sameKindFailedBefore([photo, fail, photo, fail], 'm'), 'photo')
  assert.equal(sameKindFailedBefore([photo, fail], 'm'), null)
  assert.equal(sameKindFailedBefore([photo, fail, { role: 'user', content: 'ciao' }, fail], 'm'), null)
  assert.equal(sameKindFailedBefore([photo, fail, photo, fail], 'altro'), null)
  // A plain text that went to the web is a kind of its own.
  const onWeb = { ...fail, traces: [{ name: 'web_search' }] }
  const text = { role: 'user', content: 'ciao' }
  assert.equal(sameKindFailedBefore([text, onWeb, text, onWeb], 'm'), 'web')
  assert.equal(sameKindFailedBefore([text, fail, text, onWeb], 'm'), null)
})

test('the kind of a request: Coding first, then photos, documents, long texts, then the web', () => {
  const plain = { coding: false, web: false }
  assert.equal(requestKind({ role: 'user', images: ['x'] }, { coding: true, web: true }), 'coding')
  assert.equal(requestKind({ role: 'user', images: ['x'] }, { coding: false, web: true }), 'photo')
  assert.equal(requestKind({ role: 'user', documenti: [{}] }, plain), 'document')
  assert.equal(requestKind({ role: 'user', content: 'x'.repeat(5000) }, plain), 'long')
  assert.equal(requestKind({ role: 'user', content: 'ciao' }, { coding: false, web: true }), 'web')
  assert.equal(requestKind({ role: 'user', content: 'ciao' }, { ...plain, traces: [{ name: 'fetch_page' }] }), 'web')
  assert.equal(requestKind({ role: 'user', content: 'ciao' }, plain), null)
})

test('the kind of the request the last answer replied to', () => {
  const messages = [
    { role: 'user', images: ['x'] },
    { role: 'assistant', error: 'boom' }
  ]
  assert.equal(lastRequestKind(messages, { coding: false, web: false }), 'photo')
  assert.equal(lastRequestKind([{ role: 'user', content: 'ciao' }], { coding: false, web: false }), null)
})

test('a missing model is recognised whichever quotes were in use when the error was written', () => {
  for (const [open, close] of ['«»', '“”', '""']) {
    const line = TESTI.en.errors
      .modelNotInstalled('gemma4')
      .replace(/[«“"]/, open)
      .replace(/[»”"](?!.*[»”"])/, close)
    assert.equal(errorKind(line), 'model')
  }
})
