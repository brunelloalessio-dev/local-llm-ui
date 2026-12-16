// Checks the fixed line that tells the model about the Calendar and what to say when the tool is missing.
// How to count the days is in the tool itself (`test/calendar.test.ts`), said once.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'

test('the chat prompt names the Calendar tool and the three reasons it may be missing, and not how to count days', () => {
  for (const web of [true, false]) {
    const prompt = systemPrompt('chat', web)
    assert.match(prompt, /leggi_calendario/)
    assert.match(prompt, /spenta nelle Impostazioni/)
    assert.match(prompt, /modello sia online/)
    assert.match(prompt, /ricerca web sia accesa/)
    assert.match(prompt, /spegnere Web/)
    assert.doesNotMatch(prompt, /da_giorno/)
  }
})

test('the Calendar line is the same in every request and does not depend on the model location', () => {
  const line = (text: string): string => text.split('\n\n').find((part) => part.includes('leggi_calendario')) ?? ''
  assert.ok(line(systemPrompt('chat', true)))
  assert.equal(line(systemPrompt('chat', true)), line(systemPrompt('chat', false)))
  assert.equal(line(systemPrompt('chat', true)), line(systemPrompt('chat', true, '', '', '', true)))
})

test('reports do not carry the Calendar line', () => {
  assert.doesNotMatch(systemPrompt('digest', true), /leggi_calendario/)
})
