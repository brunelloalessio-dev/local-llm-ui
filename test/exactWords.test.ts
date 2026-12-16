// Checks the numbers written in letters, the text counts and the tax code's date of birth (`shared/exact/`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkFormat } from '../src/shared/exact/formats'
import { englishWords, italianWords } from '../src/shared/exact/words'
import { runExactTool } from '../src/main/reply/exactTools'

const today = new Date(2026, 11, 17)
const letters = (value: unknown, language = 'it', euro = false) =>
  checkFormat('numero_in_lettere', value, { lingua: language, euro }).lettere

test('Italian numbers: joins, accents and the elisions of the tens', () => {
  const cases: [number, string][] = [
    [0, 'zero'],
    [3, 'tre'],
    [21, 'ventuno'],
    [28, 'ventotto'],
    [83, 'ottantatré'],
    [101, 'centouno'],
    [180, 'centottanta'],
    [1000, 'mille'],
    [1234, 'milleduecentotrentaquattro'],
    [2021, 'duemilaventuno'],
    [21000, 'ventunomila'],
    [100000, 'centomila'],
    [1000000, 'un milione'],
    [1234567, 'un milione duecentotrentaquattromilacinquecentosessantasette'],
    [2000001, 'due milioni uno'],
    [3000000000, 'tre miliardi']
  ]
  for (const [n, words] of cases) assert.equal(italianWords(n), words, String(n))
})

test('English numbers: hyphens and «and» after the hundreds', () => {
  assert.equal(englishWords(21), 'twenty-one')
  assert.equal(englishWords(100), 'one hundred')
  assert.equal(englishWords(1234), 'one thousand two hundred and thirty-four')
  assert.equal(englishWords(1_000_005), 'one million and five')
  assert.equal(englishWords(2_500_000_000), 'two billion five hundred million')
})

test('a euro amount in letters, with cents, for a cheque, in both languages', () => {
  const amount = checkFormat('numero_in_lettere', '1.234,56', { euro: true })
  assert.equal(amount.lettere, 'milleduecentotrentaquattro euro e cinquantasei centesimi')
  assert.equal(amount.con_cifre, 'milleduecentotrentaquattro euro e 56/100')
  assert.equal(amount.assegno, 'milleduecentotrentaquattro/56')
  assert.equal(letters('1,234.56', 'en', true), 'one thousand two hundred and thirty-four euros and fifty-six cents')
  assert.equal(letters('1', 'it', true), 'un euro')
  assert.equal(letters('1.01', 'it', true), 'un euro e un centesimo')
  assert.equal(letters('1', 'en', true), 'one euro')
  assert.equal(letters('2000000', 'it', true), 'due milioni di euro')
  assert.equal(letters('12,5', 'it', true), 'dodici euro e cinquanta centesimi')
  assert.equal(letters(1234.56, 'it', true), 'milleduecentotrentaquattro euro e cinquantasei centesimi')
})

test('a plain number with decimals, a negative one, and how the writing was read', () => {
  assert.equal(letters('3,05'), 'tre virgola zero cinque')
  assert.equal(letters('12345.5', 'en'), 'twelve thousand three hundred and forty-five point five')
  assert.equal(letters('-5'), 'meno cinque')
  assert.equal(checkFormat('numero_in_lettere', '1.234', {}).numero, '1234')
  assert.equal(checkFormat('numero_in_lettere', '1,234', {}).numero, '1234')
})

test('numbers in letters refuse what they cannot write, and say what to fix', () => {
  const bad = (value: unknown, options: object = {}) => 'errore' in checkFormat('numero_in_lettere', value, options)
  assert.ok(bad('mille'))
  assert.ok(bad('1.2.3'))
  assert.ok(bad('1,2,3'))
  assert.ok(bad('1234567890123'))
  assert.ok(bad('0,1234567'))
  assert.ok(bad('1,234', { lingua: 'fr' }))
  assert.ok(bad('10.1234', { euro: true }))
  assert.ok(bad(''))
  assert.ok(bad(undefined))
  assert.ok(!bad('999999999999'))
})

test('counts words, characters with and without spaces, and lines', () => {
  const text = 'Ciao  a tutti, è già\n\nsera 👍\n'
  assert.deepEqual(
    (({ parole, caratteri_con_spazi, caratteri_senza_spazi, righe, righe_non_vuote, paragrafi }) => ({
      parole,
      caratteri_con_spazi,
      caratteri_senza_spazi,
      righe,
      righe_non_vuote,
      paragrafi
    }))(checkFormat('conta_testo', text) as Record<string, number>),
    { parole: 7, caratteri_con_spazi: 28, caratteri_senza_spazi: 20, righe: 3, righe_non_vuote: 2, paragrafi: 2 }
  )
  assert.equal(checkFormat('conta_testo', 'una').parole, 1)
  assert.ok('errore' in checkFormat('conta_testo', '   '))
  assert.ok('errore' in checkFormat('conta_testo', 'x'.repeat(100_001)))
})

/** The first 15 characters of a tax code with the control letter that makes it well written. */
function withControl(start: string): string {
  const letter = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(
    (candidate) => !/ultima lettera/.test(String(checkFormat('codice_fiscale', start + candidate, { today }).errore))
  )
  return start + letter
}

test('a tax code gives the date of birth, the sex and the age, and refuses a day that does not exist', () => {
  const man = checkFormat('codice_fiscale', 'RSSMRA85T10A562S', { today })
  assert.equal(man.data_di_nascita, '1985-12-10')
  assert.equal(man.sesso, 'M')
  assert.equal(man.anni_compiuti, 41)
  // A woman born on 10 December 2010 (day + 40, year 10 is read as 2010) turns 16 in a few days.
  const woman = checkFormat('codice_fiscale', withControl('RSSMRA10T50A562'), { today })
  assert.equal(woman.valido, true)
  assert.equal(woman.sesso, 'F')
  assert.equal(woman.data_di_nascita, '2010-12-10')
  assert.equal(woman.anni_compiuti, 16)
  assert.match(String(woman.nota), /1910/)
  // 31 February: the control letter is right, the day is not.
  const never = checkFormat('codice_fiscale', withControl('RSSMRA85B31A562'), { today })
  assert.equal(never.valido, false)
  assert.match(String(never.errore), /non esiste/)
})

test('a tool call writes a number in letters for the model and the screen', () => {
  const run = runExactTool('controlla_formato', { tipo: 'numero_in_lettere', testo: '250', euro: true }, today)
  assert.match(JSON.parse(run.risposta).lettere, /duecentocinquanta euro/)
  assert.equal(run.trace.failed, undefined)
  assert.equal(runExactTool('controlla_formato', { tipo: 'numero_in_lettere', testo: 'x' }, today).trace.failed, true)
})

test('thousands ending in three, a decimal starting with zero, and «and» before the last digits', () => {
  assert.equal(italianWords(23000), 'ventitremila')
  assert.equal(italianWords(123000), 'centoventitremila')
  assert.equal(italianWords(23003), 'ventitremilatre')
  assert.equal(letters('0,500'), 'zero virgola cinquecento')
  assert.equal(englishWords(1050), 'one thousand and fifty')
  assert.equal(englishWords(1234), 'one thousand two hundred and thirty-four')
})
