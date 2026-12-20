import assert from 'node:assert/strict'
import test from 'node:test'
import { diffTexts, textDiffTable } from '../src/shared/textDiff'

const v1 = 'Il canone è di 800 euro al mese. Il contratto dura 4 anni. Il recesso richiede 6 mesi di preavviso.'
const v2 =
  'Il canone è di 850 euro al mese. Il contratto dura 4 anni. Il recesso richiede 6 mesi di preavviso. La caparra è di 2 mensilità.'

test('a changed price is one rewritten sentence and a new clause is an entered one', () => {
  const { changes } = diffTexts(v1, v2)
  assert.deepEqual(
    changes.map((c) => c.kind),
    ['cambiata', 'entrata']
  )
  assert.match(changes[0].before, /800/)
  assert.match(changes[0].after, /850/)
  assert.match(changes[1].after, /caparra/)
})

test('a removed sentence is «uscita», and equal texts have no changes', () => {
  assert.deepEqual(
    diffTexts('A uno. B due. C tre.', 'A uno. C tre.').changes.map((c) => [c.kind, c.before]),
    [['uscita', 'B due.']]
  )
  const same = diffTexts(v1, v1)
  assert.equal(same.changes.length, 0)
  assert.equal(textDiffTable(same), 'Nessuna differenza tra i due testi.')
})

test('the table escapes bars and says how many changes were left out', () => {
  assert.match(textDiffTable(diffTexts('Voce a|b.', 'Voce c|d.')), /Voce a\\\|b\./)
  const many = (word: string) => Array.from({ length: 60 }, (_, i) => `${word} ${i}.`).join('\n')
  const big = diffTexts(many('Prima'), many('Dopo'))
  assert.equal(big.changes.length, 40)
  assert.equal(big.more, 20)
  assert.match(textDiffTable(big), /altre 20 differenze/)
})
