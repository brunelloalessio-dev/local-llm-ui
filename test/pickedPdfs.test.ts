// The PDFs a phone keeps at hand (`renderer/src/pickedPdfs.ts`): each document finds its own file.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hasPicked, keepPicked, pickedPdf } from '../src/renderer/src/pickedPdfs'

const file = (words: string) => new File([words], 'modulo.pdf')
const doc = (testo: string) => ({ nome: 'modulo.pdf', testo })

test('two forms that differ only in a figure near the end keep their own file', async () => {
  const same = 'Modulo di richiesta. '.repeat(20)
  keepPicked(doc(`${same}100`), file('one'))
  keepPicked(doc(`${same}200`), file('two'))
  assert.equal(new TextDecoder().decode((await pickedPdf(doc(`${same}100`)))!), 'one')
  assert.equal(new TextDecoder().decode((await pickedPdf(doc(`${same}200`)))!), 'two')
  assert.equal(await pickedPdf(doc('altro')), null)
})

test('only the last ones are kept', () => {
  for (let index = 0; index < 9; index += 1) keepPicked(doc(`numero ${index}`), file(''))
  assert.equal(hasPicked(doc('numero 0')), false)
  assert.equal(hasPicked(doc('numero 8')), true)
})
