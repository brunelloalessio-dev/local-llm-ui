import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canTidy, tidyPrompt, tidyResult } from '../src/shared/dictationTidy'

test('only a dictated piece of a reasonable length is worth tidying', () => {
  assert.equal(canTidy('ciao'), false)
  assert.equal(canTidy('ehm allora cioè volevo dire'), true)
  assert.equal(canTidy('a'.repeat(30_000)), false)
})

test('the request holds the text and asks for nothing else back', () => {
  const prompt = tidyPrompt('  ehm ciao  ')
  assert.ok(prompt.endsWith('\nehm ciao'))
  assert.match(prompt, /solo con il testo ripulito/)
})

test('the answer loses the quotes and fences the model puts around it', () => {
  assert.equal(tidyResult('"Ciao, come stai?"'), 'Ciao, come stai?')
  assert.equal(tidyResult('«Ciao.»'), 'Ciao.')
  assert.equal(tidyResult('```\nCiao.\n```'), 'Ciao.')
  assert.equal(tidyResult('Disse "ciao" e "arrivederci"'), 'Disse "ciao" e "arrivederci"')
  assert.equal(tidyResult('"a" e "b"'), '"a" e "b"')
})
