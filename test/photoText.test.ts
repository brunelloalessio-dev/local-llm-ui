import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modelCapabilities, photoTextNote } from '../src/shared/visionText'

test('the capabilities are the ones Ollama lists, vision and tools', () => {
  assert.deepEqual(modelCapabilities({ capabilities: ['completion', 'vision', 'tools'] }), ['vision', 'tools'])
  assert.deepEqual(modelCapabilities({ capabilities: ['completion', 'tools'] }), ['tools'])
})

test('without a list it cannot be known', () => {
  assert.equal(modelCapabilities({}), null)
  assert.equal(modelCapabilities('nope'), null)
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
