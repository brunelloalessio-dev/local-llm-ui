// Checks the revision of a text: the word comparison, the decisions and the final text.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decide, diffParts, finalText, revisionFromArgs } from '../src/shared/revision'

test('joining the kept and removed pieces gives the original, the kept and added ones the revised', () => {
  const original = 'Ciao Mario,\nti scrivo per il   preventivo di ieri.'
  const revised = 'Buongiorno Mario,\nle scrivo per il preventivo di ieri, grazie.'
  const parts = diffParts(original, revised)
  assert.equal(parts.map((part) => (part.kind === 'same' ? part.text : part.del)).join(''), original)
  assert.equal(parts.map((part) => (part.kind === 'same' ? part.text : part.ins)).join(''), revised)
})

test('a single word changed is one change with the words around it kept', () => {
  assert.deepEqual(diffParts('a b c', 'a x c'), [
    { kind: 'same', text: 'a ' },
    { kind: 'change', index: 0, del: 'b', ins: 'x' },
    { kind: 'same', text: ' c' }
  ])
})

test('equal texts have no change, and changes are numbered in order', () => {
  assert.deepEqual(diffParts('uguale', 'uguale'), [{ kind: 'same', text: 'uguale' }])
  const parts = diffParts('a b c d e', 'a B c D e')
  assert.deepEqual(
    parts.filter((part) => part.kind === 'change').map((part) => part.index),
    [0, 1]
  )
})

test('the final text takes only the accepted changes', () => {
  const made = revisionFromArgs({ testo: 'a B c D e' }, 'a b c d e', 'Nota')
  assert.ok('revision' in made)
  const { revision } = made
  assert.deepEqual(revision.decisions, ['pending', 'pending'])
  assert.equal(finalText(revision), 'a b c d e')
  assert.equal(finalText(decide(revision, 0, 'accepted')), 'a B c d e')
  assert.equal(finalText(decide(revision, -1, 'accepted')), 'a B c D e')
  assert.equal(finalText(decide(decide(revision, -1, 'accepted'), 1, 'rejected')), 'a B c d e')
})

test('an empty, equal or too long revision is refused', () => {
  assert.ok('errore' in revisionFromArgs({ testo: '  ' }, 'a', 'x'))
  assert.ok('errore' in revisionFromArgs({ testo: 'a' }, 'a', 'x'))
  assert.ok('errore' in revisionFromArgs({ testo: 'b'.repeat(40_000) }, 'a', 'x'))
  assert.ok('errore' in revisionFromArgs({}, 'a', 'x'))
})

test('a long text with a small change is compared quickly', () => {
  const body = Array.from({ length: 4000 }, (_, index) => `parola${index}`).join(' ')
  const started = Date.now()
  const parts = diffParts(body, body.replace('parola2000', 'cambiata'))
  assert.equal(parts.filter((part) => part.kind === 'change').length, 1)
  assert.ok(Date.now() - started < 1000)
})
