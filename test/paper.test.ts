// «Cosa mi è arrivato?»: what is read on a photographed paper, and how two readings are put together.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentDeadlines } from '../src/shared/deadlines'
import { amountsIn, doubtsFrom, settle } from '../src/shared/doubleReading'
import {
  asksPaper,
  isLegal,
  letterFacts,
  numbersRead,
  paperFrom,
  paperText,
  receivedNumbers,
  whichPaper,
  type PaperCard,
  type PaperFacts
} from '../src/shared/paper'
import { namesDay, parseVisionLines, whereDay, type PaperLine } from '../src/shared/paperLines'
import { checkedFacts, checkedReceipt } from '../src/shared/paperReading'
import { realDay } from '../src/shared/validate'
import { TESTI } from '../src/shared/lingue/index'

const NOW = new Date(2026, 11, 23)
const line = (text: string, top: number): PaperLine => ({ text, box: [0.1, top, 0.8, 0.03] })
const FACTS: PaperFacts = {
  name: 'Bolletta della luce',
  from: 'Luce Viva',
  says: 'Bolletta di ottobre.',
  todo: 'Pagare.',
  day: '2027-01-08',
  words: 'Scadenza 08/01/2027',
  cents: 8742
}
const PAGE = [
  line('Luce Viva S.p.A. · emessa il 10/12/2026', 0.1),
  line('Totale da pagare 87,42 €', 0.4),
  line('Scadenza 08/01/2027', 0.5)
]

test('the words of the button are recognised in every language, and nothing else is', () => {
  for (const { paper } of Object.values(TESTI)) {
    assert.ok(asksPaper(paper.request), paper.request)
    assert.ok(!asksPaper(paper.replyRequest))
  }
  assert.ok(asksPaper("Che carta e' questa?"))
  // The words of the button until 3.11: a page still open on a phone sends them.
  assert.ok(asksPaper('Cosa mi è arrivato?') && asksPaper('What came in the mail?'))
  assert.ok(!asksPaper('Cosa c’è in questa foto?'))
})

test('the answers of the model are checked, whatever they hold', () => {
  assert.equal(whichPaper('{"tipo":"bolletta"}'), 'bill')
  assert.equal(whichPaper('```json\n{"tipo":"lettera"}\n```'), 'letter')
  for (const wrong of ['{"tipo":"constructor"}', '{}', 'una lettera', '[]']) assert.equal(whichPaper(wrong), null)
  const facts = letterFacts(
    '{"nome":"Multa","mittente":"Comune","dice":"Sosta vietata.","da_fare":"","parole_data":"entro 30 giorni","giorno":"2027-02-30","importo":"€ 1.042,00"}'
  )
  assert.equal(facts?.day, '')
  assert.equal(facts?.cents, 104200)
  assert.equal(facts?.words, 'entro 30 giorni')
  assert.equal(letterFacts('{"nome":"","dice":""}'), null)
  assert.equal(numbersRead('{"totale":"","giorno":""}'), null)
  assert.equal(realDay('2027-02-28'), '2027-02-28')
  assert.equal(realDay('28/02/2027'), '')
})

test('a day is found on the paper however it is written, and never one of another year', () => {
  for (const text of [
    'entro il 15 gennaio 2027',
    'entro 15/01/2027',
    'il 15.1.27',
    'entro il 15 gennaio',
    '15-01-2027'
  ])
    assert.ok(namesDay(text, '2027-01-15', NOW), text)
  for (const text of ['15 gennaio 2026', 'il 5 gennaio 2027', '115 gennaio', '15/11/2027', 'art. 15'])
    assert.ok(!namesDay(text, '2027-01-15', NOW), text)
})

test('without its year a day is only the next one, and a guessed year is in doubt', () => {
  assert.ok(!namesDay('entro il 15 gennaio', '2028-01-15', NOW))
  assert.ok(!namesDay('entro il 15 gennaio', '2026-01-15', NOW))
  // Where it must be written whole, as in a dossier, «3/4» proves nothing.
  assert.ok(!namesDay('foglio 15/1 di 20', '2027-01-15'))
  const page = [line('Pagare entro il 15 gennaio', 0.5)]
  assert.equal(checkedFacts({ ...FACTS, day: '2027-01-15', cents: null }, [page], null, NOW).doubts, undefined)
  assert.deepEqual(checkedFacts({ ...FACTS, day: '2028-01-15', cents: null }, [page], null, NOW).doubts, {
    day: ['2028-01-15']
  })
})

test('the place of a date is the line with the words around it, also when it goes on in the next one', () => {
  const pages = [[line('Torino, 15 gennaio 2027', 0.1), line('delega firmata entro il 15 gennaio 2027', 0.5)]]
  assert.equal(whereDay(pages, '2027-01-15', 'consegnare la delega entro il 15 gennaio', NOW)?.box[1], 0.5)
  const split = whereDay([[], [line('entro il 15', 0.2), line('gennaio 2027', 0.24)]], '2027-01-15', '', NOW)
  assert.equal(split?.photo, 1)
  assert.ok(Math.abs((split?.box[3] ?? 0) - 0.07) < 1e-9)
  assert.equal(whereDay(pages, '2027-01-16', '', NOW), null)
})

test('what the helper prints is checked', () => {
  const lines = [
    { text: 'Ciao', box: [0.1, 0.2, 0.3, 0.05] },
    { text: 'x', box: [2, 0, 1, 1] }
  ]
  assert.deepEqual(parseVisionLines(JSON.stringify({ pages: [lines] }), 1), [[lines[0]]])
  for (const wrong of ['', '{}', '{"pages":[]}', '{"error":"bad-args"}']) assert.equal(parseVisionLines(wrong, 1), null)
})

test('two readings that agree give a sure number, the others both values', () => {
  assert.deepEqual(settle(1, 1), { value: 1 })
  assert.deepEqual(settle<number>(null, null), { value: null })
  assert.deepEqual(settle(null, 5, true), { value: 5 })
  assert.deepEqual(settle(null, 5), { value: 5, doubt: [5] })
  assert.deepEqual(settle(4710, 4110), { value: 4710, doubt: [4710, 4110] })
  assert.deepEqual([...amountsIn('Totale 1.234,50 € e 12.30, tel. 0111234567')], [123450, 1230])
})

test('a bill: the Mac confirms day and sum, or they are in doubt', () => {
  const sure = checkedFacts(FACTS, [PAGE], null, NOW)
  assert.equal(sure.doubts, undefined)
  assert.equal(sure.box?.[1], 0.5)
  assert.deepEqual(checkedFacts({ ...FACTS, cents: 8142 }, [PAGE], null).doubts, { cents: [8742, 8142] })
  // ! A date that is nowhere on the paper is never given as sure.
  const invented = checkedFacts({ ...FACTS, day: '2027-01-18' }, [PAGE], null)
  assert.deepEqual(invented.doubts, { day: ['2027-01-18'] })
  assert.equal(invented.box, undefined)
})

test('where the Mac does not read, the second look of the model decides', () => {
  assert.equal(checkedFacts(FACTS, null, { day: FACTS.day, cents: FACTS.cents }).doubts, undefined)
  assert.deepEqual(checkedFacts(FACTS, null, { day: FACTS.day, cents: 8142 }).doubts, { cents: [8742, 8142] })
  assert.deepEqual(checkedFacts(FACTS, null, null).doubts, { cents: [8742], day: ['2027-01-08'] })
})

test('a receipt read twice', () => {
  const text = 'TOTALE COMPLESSIVO 47,10\n12-12-2026 18:42'
  assert.deepEqual(checkedReceipt(text, { day: '2026-12-12', cents: 4710 }, NOW), { day: '2026-12-12', cents: 4710 })
  assert.deepEqual(checkedReceipt(text, { day: '2026-12-12', cents: 4110 }, NOW).doubts, { cents: [4710, 4110] })
  // The end of an offer is no day of purchase.
  assert.deepEqual(checkedReceipt('', { day: '2027-03-01', cents: null }, NOW), { day: '', cents: null })
  assert.deepEqual(checkedReceipt(text, null, NOW), { day: '2026-12-12', cents: 4710 })
})

test('the document it becomes is found among the deadlines, on the day that was confirmed', () => {
  for (const kind of ['letter', 'bill'] as const) {
    const text = paperText({ ...FACTS, kind, text: 'Totale da pagare 87,42 €\nScadenza 08/01/2027' })
    const found = documentDeadlines({ id: 'a', name: 'Bolletta', text, addedAt: 0 }, NOW)
    assert.deepEqual(
      found.map(({ day, kind }) => [day, kind]),
      [['2027-01-08', kind === 'bill' ? 'payment' : 'expiry']]
    )
  }
  assert.ok(!paperText({ ...FACTS, day: '', cents: null, kind: 'letter', text: '' }).includes('Scadenza'))
})

test('a day corrected by hand is the only one among the deadlines', () => {
  const text = paperText({ ...FACTS, day: '2027-01-17', kind: 'letter', text: 'Scadenza 15/01/2027' })
  const days = (of: string) => documentDeadlines({ id: 'a', name: 'Lettera', text: of, addedAt: 0 }, NOW)
  assert.deepEqual(
    days(text).map(({ day }) => day),
    ['2027-01-17']
  )
  assert.deepEqual(days(paperText({ ...FACTS, day: '', kind: 'letter', text: 'Scadenza 15/01/2027' })), [])
})

test('a saved card and a click are checked', () => {
  const card: PaperCard = {
    ...FACTS,
    kind: 'bill',
    photo: 0,
    box: [0.1, 0.5, 0.8, 0.03],
    text: 'x',
    doubts: { cents: [1, 2] }
  }
  assert.deepEqual(paperFrom(JSON.parse(JSON.stringify(card))), card)
  // Where a file was opened for the calendar, the card goes on saying so; without a day it says nothing.
  const file = { ...card, reminded: '2027-01-08', remindedFile: true as const }
  assert.deepEqual(paperFrom(JSON.parse(JSON.stringify(file))), file)
  assert.equal(paperFrom({ ...file, reminded: '' })?.remindedFile, undefined)
  assert.equal(paperFrom({ ...card, kind: 'receipt' }), undefined)
  assert.equal(paperFrom({ ...card, cents: 1.5 }), undefined)
  assert.equal(doubtsFrom({ cents: ['1'], day: ['ieri'] }), undefined)
  assert.deepEqual(receivedNumbers({ day: '', cents: null }), { day: '', cents: null })
  for (const wrong of [null, { day: '2027-13-01', cents: 1 }, { day: '', cents: -1 }, { day: '' }])
    assert.equal(receivedNumbers(wrong), null)
})

test('under a fine the card says that Fioca gives no opinion', () => {
  assert.ok(isLegal({ name: 'Multa', says: '' }))
  assert.ok(isLegal({ name: 'Verbale', says: 'Sosta vietata' }))
  assert.ok(!isLegal({ name: 'Circolare', says: 'Le iscrizioni si chiudono il 31 gennaio.' }))
})
