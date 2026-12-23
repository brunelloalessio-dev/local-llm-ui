// «Controlla questo contratto»: the words of the model are looked for in the document before they are shown.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TESTI } from '../src/shared/lingue/index'
import {
  asksContract,
  contractCheck,
  contractForModel,
  contractFrom,
  contractRows,
  CONTRACT_KINDS
} from '../src/shared/contract'
import { quoteFinder } from '../src/shared/quoteCheck'

const NOW = new Date(2026, 11, 23)
const TEXT =
  '[pagina 1]\nIl presente contratto dura dodici mesi dal 1° marzo 2026.\nQuota di tesse-\nramento: € 35,00.\n\n' +
  '[pagina 2]\nIn mancanza di disdetta il contratto s’intende tacitamente rinnovato per uguale periodo. La disdetta va inviata\n\n' +
  '[pagina 3]\na mezzo raccomandata almeno 60 giorni prima della scadenza del 28/02/2027.'
const find = quoteFinder(TEXT)
const answer = (more: Record<string, unknown>) =>
  JSON.stringify({ durata: [], rinnovo: [], disdetta: [], penali: [], costi: [], ...more })

test('the button asks for it in every language, and other questions do not', () => {
  for (const { casella } of Object.values(TESTI)) {
    assert.ok(asksContract(casella.documentAction.contract.request))
    assert.ok(!asksContract(casella.documentAction.dates.request))
  }
  assert.ok(asksContract('Controlla la polizza della casa'))
  assert.ok(!asksContract('Scrivi un contratto di affitto'))
})

test('a quote is found whatever its signs and line breaks, on its page', () => {
  assert.deepEqual(find("il contratto S'INTENDE tacitamente rinnovato"), { page: 2 })
  assert.deepEqual(find('Quota di tesseramento: € 35,00'), { page: 1 })
  assert.deepEqual(find('dura dodici mesi … Quota di tesseramento'), { page: 1 })
  // It goes on in the next page.
  assert.deepEqual(find('La disdetta va inviata a mezzo raccomandata'), { page: 2 })
  assert.equal(find('dura ventiquattro mesi dal 1° marzo'), null)
  assert.equal(find('il contratto'), null)
  assert.deepEqual(quoteFinder('Il canone è di 500 euro al mese.')('canone è di 500 euro'), { page: null })
})

test('words, or numbers, that are not in the contract are never given as sure', () => {
  const rows = contractRows(
    answer({
      durata: [{ dice: '12 mesi', parole: 'dura dodici mesi dal' }],
      disdetta: [{ dice: '90 giorni prima', parole: 'almeno 60 giorni prima della scadenza' }],
      penali: [{ dice: 'Due mensilità', parole: 'una penale pari a due mensilità' }],
      costi: [{ dice: '', parole: 'x' }, 'niente', { dice: 'Attivazione 50 euro' }]
    }),
    find
  )
  assert.deepEqual(
    rows?.map(({ kind, page, sure }) => [kind, page, sure]),
    [
      ['length', 1, true],
      ['cancel', 3, false],
      ['penalty', null, false],
      // Said without its words: kept, to be checked.
      ['hidden', null, false]
    ]
  )
  // ! Without its lists an answer is no answer: it must not become five times «non c’è».
  for (const wrong of ['non so', '{}', '{"durata":"12 mesi"}']) assert.equal(contractRows(wrong, find), null)
})

test('the card: each thing once, the last day to cancel, and what is missing is said for what it is', () => {
  const row = contractRows(
    answer({ rinnovo: [{ dice: 'Da solo', parole: 'tacitamente rinnovato per uguale' }] }),
    find
  )!
  const check = contractCheck({ name: 'palestra.pdf', text: TEXT, cut: false }, [...row, ...row], NOW)
  assert.equal(check.rows.length, 1)
  assert.equal(check.cancelBy, '2026-12-30')
  assert.match(contractForModel(check), /Penali: non c’è/)
  const part = contractCheck({ name: 'palestra.pdf', text: TEXT, cut: true }, row, NOW)
  assert.match(contractForModel(part), /Penali: non trovato nella parte letta/)
  // Past, it is not said.
  assert.equal(contractCheck({ name: 'a', text: TEXT, cut: false }, [], new Date(2027, 0, 20)).cancelBy, undefined)
  assert.deepEqual(contractFrom(JSON.parse(JSON.stringify(check))), check)
  assert.equal(contractFrom({ rows: [] }), undefined)
  assert.equal(Object.keys(CONTRACT_KINDS).length, 5)
})
