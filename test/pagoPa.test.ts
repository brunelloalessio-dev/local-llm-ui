// The QR code of a pagoPA notice: what counts as one, and when its sum replaces the one read on the paper.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inFours, noticeFrom, noticeIn, noticesIn, parseVisionCodes } from '../src/shared/pagoPa'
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

test('the same code on two photos is one notice, and any difference makes two', () => {
  assert.equal(noticesIn([qr(1, 8742), qr(1, 8742), 'WIFI:S:casa;;']).length, 1)
  assert.equal(noticesIn([qr(1, 8742), qr(2, 8742), qr(1, 100), qr(1, 100).replace('0123', '9999')]).length, 4)
})

test('the sum of the only code is sure when someone read it on the paper too, or nobody read any', () => {
  const read = { cents: 8147, doubts: { cents: [8147, 8742], day: ['2027-01-08'] } }
  const card = withNotice(read, [qr(1, 8742)])
  assert.equal(card.cents, 8742)
  // The doubt about the day is another matter, and stays.
  assert.deepEqual(card.doubts, { day: ['2027-01-08'] })
  assert.equal(withNotice({ cents: null }, [qr(1, 8742)]).cents, 8742)
  assert.equal(withNotice(read, ['WIFI:S:casa;;']), read)
})

test('the code of one instalment never passes for the whole sum', () => {
  // The photo shows the code of an instalment only: the paper says 300 euros.
  const card = withNotice({ cents: 30000 }, [qr(2, 15000)])
  assert.deepEqual(card.doubts?.cents, [15000, 30000])
  // Both sums are written on the paper: still a doubt. A sum that is not there was read wrong.
  const paper = 'Totale 300,00 euro. Prima rata 150,00 euro.'
  assert.deepEqual(withNotice({ cents: 30000 }, [qr(2, 15000)], paper).doubts?.cents, [15000, 30000])
  assert.equal(withNotice({ cents: 38000 }, [qr(1, 30000)], paper).doubts, undefined)
  const sheet = ['https://comune.example', qr(1, 30000), qr(2, 15000), qr(3, 15000)]
  const whole = withNotice({ cents: 30000 }, sheet)
  assert.equal(whole.notice?.code, '302000000000000001')
  assert.equal(whole.doubts, undefined)
  // Two readings of the sum, and each could be the one of a code: the person chooses.
  const unsure = { cents: 15000, doubts: { cents: [15000, 30000] } }
  assert.equal(withNotice(unsure, sheet), unsure)
  // Two instalments of the same sum, a sum that no code says, no sum at all: which one is not known.
  for (const read of [{ cents: 15000 }, { cents: 777 }, { cents: null }]) assert.equal(withNotice(read, sheet), read)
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
    notice: { code: '302000000000000001', creditor: '01234567890', cents: 8742 }
  }
  assert.deepEqual(paperFrom(JSON.parse(JSON.stringify(card)))?.notice, card.notice)
  assert.equal(noticeFrom({ code: '302000000000000001', creditor: '1', cents: 1 }), undefined)
  assert.equal(noticeFrom({ code: '302000000000000001', creditor: '01234567890' }), undefined)
  assert.match(paperText(card), /Codice avviso pagoPA: 3020 0000 0000 0000 01\. .*01234567890/)
  // A sum corrected by hand is not the one of the code, and it is said.
  assert.match(paperText({ ...card, cents: 5000 }), /Codice avviso pagoPA \(per 87,42 euro\)/)
  assert.match(paperForModel(card), /3020 0000 0000 0000 01/)
  assert.equal(inFours('12345678'), '1234 5678')
})

test('what the helper prints is checked', () => {
  assert.deepEqual(parseVisionCodes('{"pages":[["a"],[],["b",3]]}'), ['a', 'b'])
  for (const wrong of ['', 'x', '{"error":"bad-args"}', '{"pages":"a"}']) assert.deepEqual(parseVisionCodes(wrong), [])
})
