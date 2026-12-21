// The quotes side by side: the model writes who asks what, the program does the sums and says what does not add up.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { looksLikeQuote, parseQuotes, quotesGrid, quotesNote, unknownAmounts } from '../src/shared/quotes'
import { it as italian } from '../src/shared/lingue/it'
import { QUOTES, QUOTES_BLOCK, quoteText } from './quoteFiles'

const words = italian.quotes
const documents = QUOTES.map(({ name, pages }) => ({ nome: name, testo: quoteText(pages) }))
const parsed = () => parseQuotes(JSON.stringify(QUOTES_BLOCK))!

test('the totals are done again, with the VAT inside, and a wrong one is seen', () => {
  const { firms } = parsed()
  assert.deepEqual(
    firms.map(({ name, vat, sum, total, written, wrong }) => [name, vat, sum, total, written, wrong]),
    [
      ['Edil Rossi', 'out', 360000, 396000, 396000, false],
      ['Verdi', 'in', 368500, 368500, 358500, true],
      ['Neri', 'unknown', 380000, 380000, 380000, false]
    ]
  )
  assert.equal(firms[0].tax, 36000)
  assert.equal(firms[1].tax, 33500)
  assert.equal(firms[2].tax, null)
})

test('a total written without the VAT is not a mistake', () => {
  const block = { ...QUOTES_BLOCK, ditte: [{ ...QUOTES_BLOCK.ditte[0], totale: 3600 }, ...QUOTES_BLOCK.ditte.slice(1)] }
  const [rossi] = parseQuotes(JSON.stringify(block))!.firms
  assert.equal(rossi.wrong, false)
  assert.equal(rossi.total, 396000)
})

test('VAT outside without its rate gives no total with VAT', () => {
  const block = { ...QUOTES_BLOCK, ditte: [{ nome: 'A', iva: 'esclusa' }, { nome: 'B' }, { nome: 'C' }] }
  const [a, b] = parseQuotes(JSON.stringify(block))!.firms
  assert.deepEqual([a.vat, a.tax, a.total, a.written], ['out', null, 360000, null])
  assert.equal(b.vat, 'unknown')
})

test('what is missing in one stays missing, and is never a zero', () => {
  const { items } = parsed()
  assert.deepEqual(items[2], { name: 'Smaltimento', cents: [25000, null, 20000] })
  const block = {
    ditte: [{ nome: 'A' }, { nome: 'B' }],
    voci: [
      { voce: 'x', importi: [1] },
      { voce: 'y', importi: ['non incluso', '12,50'] }
    ]
  }
  assert.deepEqual(parseQuotes(JSON.stringify(block))?.items, [
    { name: 'x', cents: [100, null] },
    { name: 'y', cents: [null, 1250] }
  ])
})

test('only two or three firms with something to compare are drawn', () => {
  for (const bad of [
    '{',
    '[]',
    '{"ditte":[{"nome":"A"}],"voci":[{"voce":"x","importi":[1]}]}',
    '{"ditte":[{"nome":"A"},{"nome":"B"}],"voci":[]}'
  ])
    assert.equal(parseQuotes(bad), null)
})

test('a sum that is in no quote is told, those written in another way are not', () => {
  assert.deepEqual(
    unknownAmounts(
      parsed(),
      documents.map(({ testo }) => testo)
    ),
    []
  )
  const block = structuredClone(QUOTES_BLOCK)
  block.voci[0].importi[1] = 950
  assert.deepEqual(
    unknownAmounts(
      parseQuotes(JSON.stringify(block))!,
      documents.map(({ testo }) => testo)
    ),
    [95000]
  )
})

test('the grid has a column for each firm', () => {
  const grid = quotesGrid(parsed(), words)
  assert.deepEqual(grid[0], ['Voce', 'Edil Rossi', 'Verdi', 'Neri'])
  assert.deepEqual(grid[3], ['Smaltimento', '250,00', 'manca', '200,00'])
  assert.deepEqual(grid.at(-2), ['Totale rifatto da Fioca', '3.960,00', '3.685,00', '3.800,00'])
  assert.deepEqual(grid.at(-1), ['Totale scritto', '3.960,00', '3.585,00', '3.800,00'])
})

test('the instructions go with two quotes or more, never with other papers', () => {
  assert.equal(documents.every(looksLikeQuote), true)
  assert.match(quotesNote(documents), /«preventivi»/)
  assert.doesNotMatch(quotesNote(documents), /```/)
  assert.equal(quotesNote(documents.slice(0, 1)), '')
  assert.equal(quotesNote([documents[0], { nome: 'contratto.pdf', testo: 'Contratto di affitto' }]), '')
})
