// The warranty of something bought, from the photo of its receipt (`shared/warranty.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentDeadlines } from '../src/shared/deadlines'
import {
  readReceipt,
  receivedWarranty,
  savesWarranty,
  thingBought,
  warrantyFrom,
  warrantyText
} from '../src/shared/warranty'

const NOW = new Date(2026, 11, 22)
const RECEIPT =
  'ELETTRO CASA SRL\nVia Roma 1\nDOCUMENTO COMMERCIALE\nLavatrice 8kg 499,00\nTOTALE COMPLESSIVO 499,00\nIVA 89,98\n12-03-2026 18:42'

test('the words that ask for it, and what was bought', () => {
  assert.equal(savesWarranty('Ho comprato la lavatrice', RECEIPT), true)
  assert.equal(savesWarranty('tienimi la garanzia del frigo', ''), true)
  assert.equal(savesWarranty('Ho comprato la lavatrice, che ne dici del colore?', 'un gatto'), false)
  assert.equal(savesWarranty('Quanto ho speso?', RECEIPT), false)
  assert.equal(thingBought('Ho comprato la lavatrice'), 'lavatrice')
  assert.equal(
    thingBought('Oggi ho acquistato un forno a microonde da Elettro Casa, ecco lo scontrino'),
    'forno a microonde'
  )
  assert.equal(thingBought('conserva la garanzia dell’asciugatrice'), 'asciugatrice')
  assert.equal(thingBought('salva la garanzia'), '')
})

test('day and total are read; a doubtful one stays empty', () => {
  assert.deepEqual(readReceipt(RECEIPT, NOW), { day: '2026-03-12', cents: 49900 })
  // The day with the hour is the one of the purchase.
  assert.equal(readReceipt('Promo fino al 31/01/2026\nTOTALE 10,00\n05/01/2026 10:12', NOW).day, '2026-01-05')
  assert.deepEqual(readReceipt('01/02/2026 e 03/02/2026', NOW), { day: '', cents: null })
  assert.equal(readReceipt('Validità 12/03/2030', NOW).day, '')
})

test('the document it becomes is found among the deadlines, also far ahead and with another length printed', () => {
  const kept = { what: 'lavatrice', day: '2026-03-12', cents: 49900, months: 60 }
  const text = warrantyText(kept, `${RECEIPT}\nGaranzia 24 mesi`)
  const [deadline] = documentDeadlines({ id: 'x', name: 'Garanzia lavatrice', text, addedAt: 0 }, NOW)
  assert.equal(deadline.day, '2031-03-12')
  assert.equal(deadline.kind, 'warranty')
})

test('what comes from the page is checked, and so is a saved card', () => {
  const good = { projectId: 'casa', what: ' Lavatrice ', day: '2026-03-12', cents: 49900, months: 24 }
  assert.deepEqual(receivedWarranty(good, NOW), { ...good, what: 'Lavatrice' })
  for (const bad of [
    { what: '' },
    { day: '2026-02-30' },
    { day: '2027-03-12' },
    { months: 0 },
    { months: 2.5 },
    { cents: -1 }
  ])
    assert.equal(receivedWarranty({ ...good, ...bad }, NOW), null, JSON.stringify(bad))
  const card = { what: 'x', day: '', cents: null, months: 24, text: 'y', state: 'proposed' as const }
  assert.deepEqual(warrantyFrom(card), card)
  assert.equal(warrantyFrom({ ...card, state: 'boh' }), undefined)
})

test('a paper with a total is not a purchase, and a question about a warranty is not a wish to keep it', () => {
  const quote = 'Preventivo bagno. Totale: 3.960,00 euro'
  for (const text of [
    'Ho preso questo preventivo, è caro?',
    'Ho preso una multa, come faccio ricorso?',
    'Riassumi il contratto e tieni conto della garanzia',
    'Segnalami le clausole strane sulla garanzia',
    'Ho comprato casa: questo preventivo va bene?'
  ])
    assert.equal(savesWarranty(text, quote), false, text)
  assert.equal(savesWarranty('Tieni lo scontrino della lavatrice', ''), true)
  assert.equal(savesWarranty('Ho preso una stampante, ecco lo scontrino', 'TOTALE 99,00'), true)
})
