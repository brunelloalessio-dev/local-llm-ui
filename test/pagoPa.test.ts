// The QR code of a pagoPA notice: what counts as one, and when its sum replaces the one read on the paper.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inFours, noticeFrom, noticeIn, noticeOf, parseVisionCodes } from '../src/shared/pagoPa'
import { paperForModel, paperFrom, paperText, type PaperCard } from '../src/shared/paper'
import { withNotice } from '../src/shared/paperReading'

const qr = (last: number, cents: number) => `PAGOPA|002|30200000000000000${last}|01234567890|${cents}`

test('only a whole pagoPA code is a notice, and its zeros stay', () => {
  assert.deepEqual(noticeIn(qr(1, 8742)), { code: '302000000000000001', creditor: '01234567890', cents: 8742 })
  for (const wrong of [
    '',
    'https://example.com/PAGOPA|002|302000000000000001|01234567890|8742',
    `${qr(1, 8742)}|altro`,
    'PAGOPA|002|3020000000000001|01234567890|8742',
    'PAGOPA|002|302000000000000001|01234567890|87,42',
    'PAGOPA|003|302000000000000001|01234567890|8742',
    qr(1, 0)
  ])
    assert.equal(noticeIn(wrong), null, wrong)
})

test('one code gives the sum; with instalments only the one that says the sum of the paper', () => {
  assert.equal(noticeOf([qr(1, 8742)], 8147)?.cents, 8742)
  // The same code seen twice, on two photos, is one notice.
  assert.equal(noticeOf([qr(1, 8742), qr(1, 8742)], null)?.cents, 8742)
  const sheet = ['https://comune.example', qr(1, 30000), qr(2, 15000), qr(3, 15000)]
  assert.equal(noticeOf(sheet, 30000)?.code, '302000000000000001')
  // Two instalments of the same sum: which one is not known.
  assert.equal(noticeOf(sheet, 15000), null)
  assert.equal(noticeOf(sheet, null), null)
  assert.equal(noticeOf([], 100), null)
})

test('the sum of the code takes its doubt away, and leaves the one about the day', () => {
  const read = { cents: 8147, doubts: { cents: [8147, 8742], day: ['2027-01-08'] } }
  const card = withNotice(read, [qr(1, 8742)])
  assert.equal(card.cents, 8742)
  assert.deepEqual(card.doubts, { day: ['2027-01-08'] })
  assert.equal(withNotice(read, ['WIFI:S:casa;;']), read)
})

test('a card keeps its notice on disk, and says it in the document and to the model', () => {
  const card: PaperCard = {
    kind: 'letter',
    name: 'Avviso',
    from: 'Comune',
    says: 'Tassa sui rifiuti.',
    todo: '',
    day: '',
    words: '',
    cents: 8742,
    photo: 0,
    text: '',
    notice: { code: '302000000000000001', creditor: '01234567890' }
  }
  assert.deepEqual(paperFrom(JSON.parse(JSON.stringify(card)))?.notice, card.notice)
  assert.equal(noticeFrom({ code: '302000000000000001', creditor: '1' }), undefined)
  assert.match(paperText(card), /Codice avviso pagoPA: 3020 0000 0000 0000 01\. .*01234567890/)
  assert.match(paperForModel(card), /3020 0000 0000 0000 01/)
  assert.equal(inFours('12345678'), '1234 5678')
})

test('what the helper prints is checked', () => {
  assert.deepEqual(parseVisionCodes('{"pages":[["a"],[],["b",3]]}'), ['a', 'b'])
  for (const wrong of ['', 'x', '{"error":"bad-args"}', '{"pages":"a"}']) assert.deepEqual(parseVisionCodes(wrong), [])
})
