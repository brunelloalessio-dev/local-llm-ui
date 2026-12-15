// Checks how the requests of a chat become the steps of a procedure (`shared/chatProcedure.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chatProcedure } from '../src/shared/chatProcedure'
import { PROMPT_TEXT_MAX } from '../src/shared/limits'

test('only what the person asked becomes a numbered step', () => {
  const result = chatProcedure(
    'Chiusura mese',
    [
      { role: 'user', content: 'Elenca\nle fatture' },
      { role: 'assistant', content: 'Ecco' },
      { role: 'user', content: '   ' },
      { role: 'user', content: 'Somma gli importi' }
    ],
    'Chat'
  )
  assert.deepEqual(result, { nome: 'Chiusura mese', testo: '1. Elenca le fatture\n2. Somma gli importi' })
})

test('without a title the fallback names it, and without requests there is nothing', () => {
  assert.equal(chatProcedure('', [{ role: 'user', content: 'a' }], 'Chat')?.nome, 'Chat')
  assert.equal(chatProcedure('x', [{ role: 'assistant', content: 'a' }], 'Chat'), null)
})

test('a long chat keeps whole steps and fits the limit', () => {
  const many = Array.from({ length: 100 }, () => ({ role: 'user', content: 'x'.repeat(400) }))
  const result = chatProcedure('t', many, 'Chat')!
  assert.ok(result.testo.length <= PROMPT_TEXT_MAX)
  assert.ok(result.testo.split('\n').every((line) => line.endsWith('x'.repeat(400))))
})
