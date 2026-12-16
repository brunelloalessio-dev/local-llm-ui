/**
 * Checks of IBANs, Italian VAT numbers and Italian tax codes: length, characters and check digits.
 * Pure arithmetic on the text given; nothing is looked up, sent or saved. A «valid» answer means
 * the number is well written, not that the account or the person exists.
 */
import type { FormatAnswer } from './formats'

/** IBAN length for the countries most used here; any other country is checked on the digits alone. */
const IBAN_LENGTHS: Record<string, number> = {
  IT: 27,
  SM: 27,
  CH: 21,
  DE: 22,
  FR: 27,
  ES: 24,
  GB: 22,
  NL: 18,
  BE: 16,
  AT: 20,
  PT: 25,
  LU: 20,
  IE: 22
}

/** Removes spaces, dots and dashes and uppercases: how people write these codes. */
const compact = (text: string): string => text.replace(/[\s.-]/g, '').toUpperCase()

/**
 * Checks an IBAN with the mod-97 rule.
 *
 * @param text The IBAN, with or without spaces.
 * @returns `valido` and, when it is not, `errore` with the reason.
 * @example checkIban('IT60 X054 2811 1010 0000 0123 456') // { valido: true, paese: 'IT', … }
 */
export function checkIban(text: string): FormatAnswer {
  const iban = compact(text)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) {
    return { valido: false, errore: 'Un IBAN comincia con due lettere del paese e due cifre di controllo.' }
  }
  const country = iban.slice(0, 2)
  const expected = IBAN_LENGTHS[country]
  if (expected && iban.length !== expected) {
    return { valido: false, errore: `Un IBAN ${country} ha ${expected} caratteri, questo ne ha ${iban.length}.` }
  }
  if (iban.length < 15 || iban.length > 34) {
    return { valido: false, errore: `Lunghezza ${iban.length} impossibile: un IBAN ha da 15 a 34 caratteri.` }
  }
  if (country === 'IT' && !/^\d{2}[A-Z]\d{10}[A-Z0-9]{12}$/.test(iban.slice(2))) {
    return {
      valido: false,
      errore: 'Un IBAN italiano ha, dopo le cifre di controllo, una lettera (CIN) e dieci cifre (ABI e CAB).'
    }
  }
  const moved = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (const char of moved) {
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55)
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97
  }
  if (remainder !== 1) {
    return { valido: false, errore: 'Le cifre di controllo non tornano: c’è almeno un carattere sbagliato.' }
  }
  return { valido: true, paese: country, iban: iban.replace(/(.{4})/g, '$1 ').trim() }
}

/**
 * Checks an Italian VAT number (11 digits, Luhn-style check digit).
 *
 * @param text The number, with or without the «IT» prefix.
 * @returns `valido` and, when it is not, `errore`.
 * @example checkVatNumber('IT00743110157') // { valido: true }
 */
export function checkVatNumber(text: string): FormatAnswer {
  const number = compact(text).replace(/^IT/, '')
  if (!/^\d{11}$/.test(number)) {
    return { valido: false, errore: `Una partita IVA ha 11 cifre, questa ne ha ${number.replace(/\D/g, '').length}.` }
  }
  let sum = 0
  for (let i = 0; i < 10; i += 1) {
    const digit = Number(number[i])
    if (i % 2 === 0) sum += digit
    else sum += digit * 2 > 9 ? digit * 2 - 9 : digit * 2
  }
  const check = (10 - (sum % 10)) % 10
  if (check !== Number(number[10])) {
    return { valido: false, errore: `L’ultima cifra dovrebbe essere ${check}: la partita IVA non torna.` }
  }
  return { valido: true, partita_iva: number }
}

const ODD_VALUES = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23]
/** Letters that replace the digits in the places where a tax code can be shared (omocodia). */
const OMOCODE = 'LMNPQRSTUV'
/** The letter of the month in a tax code: A is January, B February, C March, D April, E May, H June… */
const BIRTH_MONTHS = 'ABCDEHLMPRST'

/** The value of a character at an odd place (1st, 3rd…) of the tax code. */
function oddValue(char: string): number {
  return /\d/.test(char) ? ODD_VALUES[Number(char)] : ODD_VALUES[char.charCodeAt(0) - 65]
}

/** The value of a character at an even place of the tax code. */
function evenValue(char: string): number {
  return /\d/.test(char) ? Number(char) : char.charCodeAt(0) - 65
}

/**
 * Checks an Italian tax code of a person (16 characters) with its control letter.
 *
 * @param text The code, in any case.
 * @param today The day «today» means, to choose the century and count the age.
 * @returns `valido` and, when it is not, `errore`; a valid one also says sex and the date of birth (the
 * place of birth is not read: it needs the table of the municipality codes).
 * @example checkTaxCode('RSSMRA85T10A562S') // { valido: true, sesso: 'M', data_di_nascita: '1985-12-10', … }
 */
export function checkTaxCode(text: string, today: Date = new Date()): FormatAnswer {
  const code = compact(text)
  if (/^\d{11}$/.test(code)) return checkVatNumber(code)
  if (!/^[A-Z0-9]{16}$/.test(code)) {
    return { valido: false, errore: `Un codice fiscale ha 16 caratteri, questo ne ha ${code.length}.` }
  }
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPR-T][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(code)) {
    return {
      valido: false,
      errore:
        'I caratteri non sono nell’ordine di un codice fiscale (6 lettere, 2 cifre, lettera del mese, 2 cifre, lettera, 3 cifre, lettera).'
    }
  }
  let sum = 0
  for (let i = 0; i < 15; i += 1) sum += i % 2 === 0 ? oddValue(code[i]) : evenValue(code[i])
  const control = String.fromCharCode(65 + (sum % 26))
  if (control !== code[15]) {
    return { valido: false, errore: `L’ultima lettera dovrebbe essere ${control}: il codice fiscale non torna.` }
  }
  const digit = (at: number) => {
    const char = code[at]
    return /\d/.test(char) ? char : String(OMOCODE.indexOf(char))
  }
  const day = Number(digit(9) + digit(10))
  const dayOfMonth = day > 40 ? day - 40 : day
  const month = BIRTH_MONTHS.indexOf(code[8])
  const twoDigits = Number(digit(6) + digit(7))
  // The code keeps only two digits of the year: a person is taken to be at most 100 years old.
  const year = twoDigits <= today.getFullYear() % 100 ? 2000 + twoDigits : 1900 + twoDigits
  const born = new Date(Date.UTC(year, month, dayOfMonth))
  if (born.getUTCMonth() !== month || born.getUTCDate() !== dayOfMonth) {
    return {
      valido: false,
      errore: `Il codice dice nato il ${dayOfMonth} del mese ${month + 1}: quel giorno non esiste.`
    }
  }
  const birthday = new Date(today.getFullYear(), month, dayOfMonth)
  const age = today.getFullYear() - year - (birthday > today ? 1 : 0)
  return {
    valido: true,
    codice_fiscale: code,
    sesso: day > 40 ? 'F' : 'M',
    giorno_di_nascita: dayOfMonth,
    data_di_nascita: born.toISOString().slice(0, 10),
    anni_compiuti: age,
    nota:
      'Il codice ha solo le ultime due cifre dell’anno' +
      (year >= 2000 ? `: ho scelto ${year}; se la persona ha più di cento anni, l’anno è ${year - 100}` : '') +
      '. Il comune di nascita non lo leggo.'
  }
}
