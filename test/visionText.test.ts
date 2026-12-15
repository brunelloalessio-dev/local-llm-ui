import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseScannedPdf, parseVisionPages, scannedPdfDocument } from '../src/shared/visionText'

test('reads one text per picture', () => {
  assert.deepEqual(parseVisionPages('{"pages":["uno","due"]}', 2), ['uno', 'due'])
})

test('refuses an answer that does not fit what was asked', () => {
  assert.equal(parseVisionPages('{"pages":["uno"]}', 2), null)
  assert.equal(parseVisionPages('{"error":"bad-args"}', 1), null)
  assert.equal(parseVisionPages('not json', 1), null)
  assert.equal(parseVisionPages('', 1), null)
})

test('a scanned PDF answer keeps one text per page and the file length', () => {
  assert.deepEqual(parseScannedPdf('{"pages":["Premio 480",""],"total":4}'), {
    pages: ['Premio 480', ''],
    total: 4
  })
  assert.equal(scannedPdfDocument(['Premio 480', ''], 2), '[pagina 1]\nPremio 480')
  const longer = scannedPdfDocument(['Prima'], 3)
  assert.match(longer, /\[pagina 1\]\nPrima/)
  assert.match(longer, /oltre le prime 1 pagine/)
  assert.equal(scannedPdfDocument(['', '  '], 5), '')
})

test('a scanned PDF answer that does not fit is refused', () => {
  assert.equal(parseScannedPdf('{"pages":[]}'), null)
  assert.equal(parseScannedPdf('{"pages":["a"],"total":0}'), null)
  assert.equal(parseScannedPdf('{"error":"unreadable"}'), null)
  assert.equal(parseScannedPdf('not json'), null)
  assert.equal(parseScannedPdf(JSON.stringify({ pages: Array(31).fill('x'), total: 31 })), null)
})

test('a page that is not text becomes empty, and a long one is cut', () => {
  const out = parseVisionPages(JSON.stringify({ pages: [42, 'x'.repeat(70_000)] }), 2)
  assert.equal(out?.[0], '')
  assert.equal(out?.[1].length, 60_000)
})
