// Checks the time zones and the spans of hours of `calcola_data` (`shared/exact/times.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateOrTimeTool } from '../src/shared/exact/times'
import { runExactTool } from '../src/main/reply/exactTools'

/** 10:30 UTC on 17 December 2026; the zone of «here» is given, so the test does not depend on the computer. */
const now = new Date(Date.UTC(2026, 11, 17, 10, 30))
const home = 'Europe/Rome'
const ask = (args: object, at: Date = now) => dateOrTimeTool(args as Record<string, unknown>, at, home)
const clock = (answer: Record<string, unknown>, side: 'da' | 'a') => (answer[side] as { orario: string }).orario

test('what time it is in another zone, now and at a given time', () => {
  assert.equal(clock(ask({ operazione: 'fuso', a_fuso: 'America/New_York' }), 'a'), '2026-12-17 05:30')
  assert.equal(clock(ask({ operazione: 'fuso', ora: '15:00', da_fuso: 'Europe/London' }), 'a'), '2026-12-17 16:00')
  assert.equal(ask({ operazione: 'fuso', ora: '15:00', da_fuso: 'Europe/London' }).differenza_ore, 1)
  // A city by its name in Italian.
  assert.equal(clock(ask({ operazione: 'fuso', a_fuso: 'New York' }), 'a'), '2026-12-17 05:30')
  assert.equal(clock(ask({ operazione: 'fuso', a_fuso: 'Città del Messico' }), 'a'), '2026-12-17 04:30')
  // Half an hour of difference, and the next day.
  const india = ask({ operazione: 'fuso', ora: '23:30', da_fuso: 'America/Los_Angeles', a_fuso: 'Asia/Kolkata' })
  assert.equal(clock(india, 'a'), '2026-12-18 13:00')
  assert.equal(india.differenza_ore, 13.5)
})

test('a zone left out that would give «here → here» says what is missing', () => {
  assert.match(
    String(ask({ operazione: 'fuso', da_fuso: 'Europe/Rome', ora: '08:58' }).errore),
    /a_fuso.*America\/New_York/
  )
  assert.match(String(ask({ operazione: 'fuso' }).errore), /fusi sono uguali/)
  // Both written, even if the same: the answer is what was asked.
  assert.equal(
    clock(ask({ operazione: 'fuso', da_fuso: 'Europe/Rome', a_fuso: 'Europe/Rome' }), 'a'),
    '2026-12-17 11:30'
  )
})

test('a city left in the wrong field is still the city that was asked', () => {
  const inNewYork = '2026-12-17 05:30'
  // What gemma4 wrote on 20/12/2026 for «Che ore sono adesso a New York?»: the city only in the text.
  assert.equal(clock(ask({ operazione: 'fuso', testo: 'adesso a New York' }), 'a'), inNewYork)
  assert.equal(clock(ask({ operazione: 'interpreta', testo: 'adesso a New York' }), 'a'), inNewYork)
  assert.equal(clock(ask({ operazione: 'interpreta', testo: 'Che ore sono a New York?' }), 'a'), inNewYork)
  // «adesso» and «now» are no time of day: they mean the clock of this computer.
  assert.equal(clock(ask({ operazione: 'fuso', ora: 'adesso', a_fuso: 'New York' }), 'a'), inNewYork)
  // The longest name wins, and a name inside another word is not a city.
  assert.equal(clock(ask({ operazione: 'fuso', testo: 'ora a Città del Messico' }), 'a'), '2026-12-17 04:30')
  assert.match(String(ask({ operazione: 'fuso', testo: 'adesso nella limatura' }).errore), /fusi sono uguali/)
})

test('a city in the words does not change a date or an hour that was given', () => {
  const visit = ask({ operazione: 'interpreta', testo: 'martedì prossimo alle 15 a New York' })
  assert.equal(visit.ora, '15:00')
  assert.equal(visit.a, undefined)
  // A zone that is written wins over the text.
  const london = ask({ operazione: 'fuso', a_fuso: 'Londra', testo: 'New York' })
  assert.equal(clock(london, 'a'), '2026-12-17 10:30')
})

test('summer time is in the answer, also in the weeks when Europe and America change on different days', () => {
  const july = ask({
    operazione: 'fuso',
    ora: '15:00',
    data: '2026-07-01',
    da_fuso: 'Europe/London',
    a_fuso: 'Asia/Kolkata'
  })
  assert.equal(clock(july, 'a'), '2026-07-01 19:30')
  // 28 March 2027 Europe changes at 02:00 but America changed on the 14th: for two weeks the gap is 5 hours, not 6.
  assert.equal(
    ask({ operazione: 'fuso', ora: '12:00', data: '2027-03-20', da_fuso: 'America/New_York' }).differenza_ore,
    5
  )
  assert.equal(
    ask({ operazione: 'fuso', ora: '12:00', data: '2027-04-10', da_fuso: 'America/New_York' }).differenza_ore,
    6
  )
})

test('the hour that summer time skips does not exist, the one it repeats is taken once', () => {
  const skipped = ask({ operazione: 'fuso', ora: '02:30', data: '2027-03-28', da_fuso: 'Europe/Rome' })
  assert.match(String(skipped.errore), /non esiste/)
  const twice = ask({ operazione: 'fuso', ora: '02:30', data: '2026-10-25', da_fuso: 'Europe/Rome', a_fuso: 'UTC' })
  assert.equal(clock(twice, 'a'), '2026-10-25 00:30')
  assert.match(String(twice.nota), /due volte/)
})

test('a zone that does not exist, or a time that is not one, says what to write', () => {
  assert.match(String(ask({ operazione: 'fuso', a_fuso: 'Narnia' }).errore), /Fuso orario sconosciuto/)
  assert.match(String(ask({ operazione: 'fuso', ora: '25:00' }).errore), /orario/)
  assert.match(String(ask({ operazione: 'fuso', ora: 'tardi' }).errore), /orario/)
  assert.ok('errore' in ask({ operazione: 'fuso', ora: '12:00', data: '2026-02-30' }))
})

test('hours between two times, with a break, across midnight, and from now', () => {
  const day = ask({ operazione: 'ore', da: '8:45', a: '17:20', pausa_minuti: 60 })
  assert.equal(day.minuti, 455)
  assert.equal(day.ore_e_minuti, '7 ore e 35 minuti')
  assert.equal(day.ore_decimali, 7.58)
  const night = ask({ operazione: 'ore', da: '22:00', a: '6.30' })
  assert.equal(night.ore_e_minuti, '8 ore e 30 minuti')
  assert.match(String(night.nota), /giorno dopo/)
  assert.equal(ask({ operazione: 'ore', da: '9', a: '10' }).ore_e_minuti, '1 ora')
  assert.equal(ask({ operazione: 'ore', da: '9:00', a: '9:45' }).ore_e_minuti, '45 minuti')
  // From now: the local time of the computer, so the test builds «now» from local parts.
  const local = new Date(2026, 11, 17, 11, 30)
  assert.equal(ask({ operazione: 'ore', a: '18' }, local).ore_e_minuti, '6 ore e 30 minuti')
})

test('a sum of durations, and what is refused', () => {
  const sum = ask({ operazione: 'ore', durate: ['2:30', '1h45', '3'] })
  assert.equal(sum.ore_e_minuti, '7 ore e 15 minuti')
  assert.equal(sum.voci, 3)
  assert.ok('errore' in ask({ operazione: 'ore', durate: [] }))
  assert.ok('errore' in ask({ operazione: 'ore', durate: Array.from({ length: 101 }, () => '1:00') }))
  assert.ok('errore' in ask({ operazione: 'ore', da: '9:75', a: '10' }))
  assert.ok('errore' in ask({ operazione: 'ore', da: '9', a: '10', pausa_minuti: 90 }))
  assert.ok('errore' in ask({ operazione: 'ore', da: '9', a: '10', pausa_minuti: -5 }))
  assert.ok('errore' in ask({ operazione: 'ore', da: '9', a: '10', pausa_minuti: 1.5 }))
  assert.ok('errore' in ask({ operazione: 'ore', da: '9' }))
})

test('the old operations still go through the same entry point, and a tool call shows the step', () => {
  assert.equal(ask({ operazione: 'giorno', data: '2027-03-03' }).giorno_settimana, 'mercoledì')
  assert.match(String(ask({ operazione: 'boh' }).errore), /fuso o ore/)
  const run = runExactTool('calcola_data', { operazione: 'ore', da: '8:00', a: '12:30' }, now)
  assert.equal(JSON.parse(run.risposta).ore_e_minuti, '4 ore e 30 minuti')
  assert.match(run.trace.label, /ore/)
})

test('24:00 is the end of a day for hours but not a time of the day, and a decimal point is not a duration', () => {
  assert.equal(ask({ operazione: 'ore', da: '9:00', a: '24:00' }).ore_e_minuti, '15 ore')
  assert.ok('errore' in ask({ operazione: 'fuso', ora: '24:00', da_fuso: 'Europe/London' }))
  assert.ok('errore' in ask({ operazione: 'ore', durate: ['1.50'] }))
})

test('a difference with only «data» counts from today to that day, as a model often asks it', () => {
  const answer = ask({ operazione: 'differenza', data: '2026-12-25' })
  assert.equal(answer.giorni, 8)
  // «da» and «a» still win when they are given.
  assert.equal(ask({ operazione: 'differenza', da: '2026-12-20', a: '2026-12-25', data: '2030-01-01' }).giorni, 5)
})

test('«data» with «a» and no «da» is the start of the difference', () => {
  assert.equal(ask({ operazione: 'differenza', data: '2026-12-20', a: '2026-12-25' }).giorni, 5)
})

test('«da» with «data» and no «a» ends the difference on «data»', () => {
  assert.equal(ask({ operazione: 'differenza', da: '2026-12-20', data: '2026-12-25' }).giorni, 5)
})
