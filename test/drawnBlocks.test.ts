// The blocks a model writes on one line are put back in shape (`shared/drawnBlocks.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blockKind, openBlocks } from '../src/shared/drawnBlocks'

test('a block written all on one line is opened, as gemma4 writes it', () => {
  assert.equal(
    openBlocks('Ecco.\n```contatto {"nome":"Laura"}```\nFatto.'),
    'Ecco.\n```contatto\n{"nome":"Laura"}\n```\nFatto.'
  )
  assert.equal(
    openBlocks('```ricetta {"titolo":"x",\n"persone":4}\n```'),
    '```ricetta\n{"titolo":"x",\n"persone":4}\n```'
  )
  assert.equal(
    openBlocks('```mail {"a":"x"}```\n\n```qr {"testo":"y"}```'),
    '```mail\n{"a":"x"}\n```\n\n```qr\n{"testo":"y"}\n```'
  )
})

test('everything else stays as it is', () => {
  for (const text of [
    '```contatto\n{"nome":"Laura"}\n```',
    '```js {1,3}\ncode\n```',
    'usa ```contatto {"nome"}``` così',
    '```contatto {"nome":"Lau',
    '```\n```contatto {}\n',
    'niente'
  ])
    assert.equal(openBlocks(text), text)
})

test('a block called «json» is known by its fields, and other data stays code', () => {
  assert.equal(blockKind('json', '{"nome":"Laura","telefono":"347","indirizzo":"x"}'), 'contatto')
  assert.equal(blockKind('json', '{"a":"a@b.it","oggetto":"x","testo":"y"}'), 'mail')
  assert.equal(blockKind('json', '{"titolo":"x","persone":4,"ingredienti":["a"],"passi":[]}'), 'ricetta')
  assert.equal(blockKind('ricetta', '{}'), 'ricetta')
  // Asked for as data: another field, or too few of them.
  assert.equal(blockKind('json', '{"nome":"Laura","telefono":"347","eta":40}'), 'json')
  assert.equal(blockKind('json', '{"nome":"Laura"}'), 'json')
  assert.equal(blockKind('json', '[1]'), 'json')
  assert.equal(blockKind('js', '{"a":"b","testo":"c"}'), 'js')
  assert.equal(blockKind(undefined, 'x'), undefined)
})
