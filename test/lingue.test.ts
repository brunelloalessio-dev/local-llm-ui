import assert from 'node:assert/strict'
import { test } from 'node:test'
import { linguaDa, linguaValida, LINGUE } from '../src/shared/lingue/index'
import { impostazioniRicevute } from '../src/shared/richieste'

test('di partenza si segue la lingua del dispositivo', () => {
  assert.equal(linguaDa('auto', 'it-IT'), 'it')
  assert.equal(linguaDa(undefined, 'en-US'), 'en')
  // Chi non ha la sua lingua legge l'inglese.
  assert.equal(linguaDa('auto', 'de-DE'), 'en')
})

test('una lingua scelta vale su ogni dispositivo', () => {
  assert.equal(linguaDa('it', 'en-US'), 'it')
  assert.equal(linguaDa('en', 'it-IT'), 'en')
})

test('dalla rete passa solo una lingua che esiste', () => {
  for (const lingua of ['auto', ...LINGUE]) assert.equal(linguaValida(lingua), true)
  for (const altro of ['de', '', 'toString', 3, null]) assert.equal(linguaValida(altro), false)
  assert.deepEqual(impostazioniRicevute({ lingua: 'en' }), { lingua: 'en' })
  assert.deepEqual(impostazioniRicevute({ lingua: 'klingon' }), {})
})
