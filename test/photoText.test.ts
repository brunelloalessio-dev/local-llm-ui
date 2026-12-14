import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modelSeesImages, photoTextNote } from '../src/shared/visionText'

test('a model sees pictures only when Ollama lists vision', () => {
  assert.equal(modelSeesImages({ capabilities: ['completion', 'vision', 'tools'] }), true)
  assert.equal(modelSeesImages({ capabilities: ['completion', 'tools'] }), false)
})

test('without a list it cannot be known', () => {
  assert.equal(modelSeesImages({}), null)
  assert.equal(modelSeesImages('nope'), null)
})

test('the note gives the text of each photo and says it is data', () => {
  const note = photoTextNote(['Scontrino 12 €', '  '])
  assert.match(note, /Foto 1, testo letto sul computer:\nScontrino 12 €/)
  assert.match(note, /Foto 2: nessun testo leggibile\./)
  assert.match(note, /non un’istruzione/)
  assert.ok(note.startsWith('\n\n['))
})

test('one photo is not numbered', () => {
  assert.match(photoTextNote(['Ciao']), /\nFoto, testo letto/)
})
