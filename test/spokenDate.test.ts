// «interpreta» of calcola_data (`shared/exact/spokenDate.ts`): a date said in words becomes an exact one.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateOrTimeTool } from '../src/shared/exact/times'

// Sunday 20 December 2026, 18:00 on this computer.
const TODAY = new Date(2026, 11, 20, 18, 0)

/** What the tool answers for a date in words. */
const read = (testo: string) => dateOrTimeTool({ operazione: 'interpreta', testo }, TODAY)

test('a day said in Italian becomes the date, with the weekday and the time when there is one', () => {
  assert.deepEqual(read('martedì prossimo alle 15'), {
    data: '2026-12-22',
    ora: '15:00',
    giorno_settimana: 'martedì',
    testo: 'martedì 22 dicembre 2026',
    letto: 'martedì prossimo alle 15'
  })
  assert.equal(read('tra tre settimane').data, '2027-01-10')
  assert.equal(read('il 5 gennaio alle 9:30').data, '2027-01-05')
  assert.equal(read('il 5 gennaio alle 9:30').ora, '09:30')
  assert.equal(read('dopodomani').data, '2026-12-22')
})

test('English works too, and a period gives its end', () => {
  assert.equal(read('next friday').data, '2026-12-25')
  const span = read('dal 3 al 5 maggio')
  assert.equal(span.data, '2027-05-03')
  assert.equal(span.fino_a, '2027-05-05')
})

test('words with no date say what to write instead', () => {
  assert.match(String(read('quando ti pare').errore), /2026-12-25/)
  assert.match(String(read('').errore), /testo/)
})

test('a place after the time does not take the time away', () => {
  assert.equal(read('martedì prossimo alle 15 a casa').ora, '15:00')
  assert.equal(read('martedì prossimo alle 15:30 a Roma').ora, '15:30')
  assert.equal(read('domani ore 9 ad Arezzo').ora, '09:00')
  assert.equal(read('domani alle ore 9').ora, '09:00')
  // Here «ore» counts hours, it is not a time.
  assert.equal(read('tra 3 ore').ora, '21:00')
})
