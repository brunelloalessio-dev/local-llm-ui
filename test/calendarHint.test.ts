// Checks the fixed line that tells the model about the Calendar and what to say when the tool is missing.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { systemPrompt } from '../src/main/prompts'

test('the chat prompt names the Calendar tool and the three reasons it may be missing', () => {
  for (const web of [true, false]) {
    const prompt = systemPrompt('chat', web)
    assert.match(prompt, /leggi_calendario/)
    assert.match(prompt, /spenta nelle Impostazioni/)
    assert.match(prompt, /modello sia online/)
    assert.match(prompt, /ricerca web sia accesa/)
    assert.match(prompt, /spegnere Web/)
    assert.match(prompt, /un giorno solo/)
    assert.match(prompt, /la prossima settimana/)
    assert.match(prompt, /da_giorno -2 e a_giorno 4/)
    assert.match(prompt, /da_giorno 5 e a_giorno 11/)
    assert.match(prompt, /più vicini/)
    assert.match(prompt, /quando è libero/)
    assert.match(prompt, /campo «libero»/)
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
