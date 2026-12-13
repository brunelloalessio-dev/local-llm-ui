// Checks that a reading done twice in the same reply is noticed, and that after a few repeats the
// Coding tools are no longer offered (the loop seen with a small model in Plan mode).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isRepeat, tooManyRepeats } from '../src/main/coding/repeats'
import type { OllamaToolCall, UiMessage } from '../src/shared/types'

/**
 * A call of the model.
 *
 * @param name - the tool
 * @param args - its arguments
 * @returns the call
 */
const call = (name: string, args: Record<string, unknown>): OllamaToolCall => ({ function: { name, arguments: args } })

test('the same reading twice is a repeat, a different one or a write is not', () => {
  const draft = { id: 'a', role: 'assistant', content: '' } as UiMessage
  assert.equal(isRepeat(draft, call('leggi_file', { percorso: 'a.ts' })), false)
  assert.equal(isRepeat(draft, call('leggi_file', { percorso: 'b.ts' })), false)
  assert.equal(isRepeat(draft, call('leggi_file', { percorso: 'a.ts' })), true)
  assert.equal(isRepeat(draft, call('modifica_file', { percorso: 'a.ts' })), false)
  assert.equal(isRepeat(draft, call('modifica_file', { percorso: 'a.ts' })), false)
  // Another reply starts from scratch.
  const other = { id: 'b', role: 'assistant', content: '' } as UiMessage
  assert.equal(isRepeat(other, call('leggi_file', { percorso: 'a.ts' })), false)
})

test('after three repeats the reply must answer', () => {
  const draft = { id: 'c', role: 'assistant', content: '' } as UiMessage
  const read = call('leggi_albero', {})
  isRepeat(draft, read)
  for (let i = 0; i < 2; i += 1) isRepeat(draft, read)
  assert.equal(tooManyRepeats(draft), false)
  isRepeat(draft, read)
  assert.equal(tooManyRepeats(draft), true)
})
