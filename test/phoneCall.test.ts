// The sheet of a phone call: the latest bill and the newest customer number of that supplier.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { callFacts, callText } from '../src/shared/phoneCall'
import { it } from '../src/shared/lingue/it'

const bill = (name: string, from: string, to: string, more = '') => ({
  name,
  text: `Bolletta energia elettrica Lumen\nPeriodo dal ${from} al ${to}\n${more}\nConsumo fatturato 200 kWh\nTotale da pagare 98,00 euro`
})

test('the latest bill, with the number printed on an earlier one', () => {
  const facts = callFacts([
    bill('marzo.pdf', '01/03/2026', '30/04/2026'),
    bill('gennaio.pdf', '01/01/2026', '28/02/2026', 'Codice cliente 4455667')
  ])
  assert.equal(facts.last?.document, 'marzo.pdf')
  assert.equal(facts.last?.cents, 9800)
  assert.equal(facts.account?.code, '4455667')
  assert.equal(callFacts([{ name: 'a.txt', text: 'Niente.' }]).firm, '')
})

test('only the lines that were written are kept', () => {
  const text = callText({ firm: 'Lumen', account: '', ask: 'Perché?', operator: '', number: '' }, '', it.dossier.call)
  assert.equal(text, 'Chi chiami: Lumen\nCosa chiedere: Perché?')
})
