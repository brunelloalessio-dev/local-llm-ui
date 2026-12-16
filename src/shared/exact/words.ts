/**
 * Numbers written in letters and text counts, for the model: a small model gets thousands and the
 * Italian joins wrong ("milleduecentotrentaquattro"), and cannot count characters (tokens are not letters).
 * Pure functions: nothing is looked up, sent or saved.
 */
import { EXACT_TEXT_MAX, EXACT_WORDS_DECIMALS_MAX, EXACT_WORDS_MAX } from '../limits'
import { isText } from '../validate'

/** What the tool hands back. The model reads it as JSON. */
export type WordsAnswer = Record<string, unknown>

const IT_UNITS = [
  'zero',
  'uno',
  'due',
  'tre',
  'quattro',
  'cinque',
  'sei',
  'sette',
  'otto',
  'nove',
  'dieci',
  'undici',
  'dodici',
  'tredici',
  'quattordici',
  'quindici',
  'sedici',
  'diciassette',
  'diciotto',
  'diciannove'
]
const IT_TENS = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta']
const EN_UNITS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen'
]
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

/** 1 to 99 in Italian: the tens lose their last vowel before «uno» and «otto», and «tre» takes an accent. */
function italianBelow100(n: number): string {
  if (n < 20) return IT_UNITS[n]
  const tens = IT_TENS[Math.floor(n / 10)]
  const unit = n % 10
  if (unit === 0) return tens
  if (unit === 1 || unit === 8) return tens.slice(0, -1) + IT_UNITS[unit]
  return tens + (unit === 3 ? 'tré' : IT_UNITS[unit])
}

/** 1 to 999 in Italian, written as one word («centoventitré»); «cento» loses its «o» before «otto» and «ottanta». */
function italianBelow1000(n: number): string {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const head = hundreds === 0 ? '' : hundreds === 1 ? 'cento' : `${IT_UNITS[hundreds]}cento`
  if (rest === 0) return head
  const tail = italianBelow100(rest)
  return head && tail.startsWith('o') ? head.slice(0, -1) + tail : head + tail
}

/**
 * A whole number in Italian: below a million the words are joined («milleduecentotrentaquattro»,
 * as on a cheque), from a million up they are separated («un milione duecentomila»).
 *
 * @param n A whole number from 0 to `EXACT_WORDS_MAX`.
 * @returns The words.
 * @example italianWords(2021) // 'duemilaventuno'
 */
export function italianWords(n: number): string {
  if (n === 0) return 'zero'
  const billions = Math.floor(n / 1e9)
  const millions = Math.floor((n % 1e9) / 1e6)
  const thousands = Math.floor((n % 1e6) / 1e3)
  const rest = n % 1e3
  const parts: string[] = []
  if (billions) parts.push(billions === 1 ? 'un miliardo' : `${italianWords(billions)} miliardi`)
  if (millions) parts.push(millions === 1 ? 'un milione' : `${italianWords(millions)} milioni`)
  const small =
    (thousands === 0 ? '' : thousands === 1 ? 'mille' : `${italianBelow1000(thousands).replace(/tré$/, 'tre')}mila`) +
    (rest ? italianBelow1000(rest) : '')
  if (small) parts.push(small)
  return parts.join(' ')
}

/** 1 to 99 in English: «twenty-one». */
function englishBelow100(n: number): string {
  if (n < 20) return EN_UNITS[n]
  const unit = n % 10
  return EN_TENS[Math.floor(n / 10)] + (unit ? `-${EN_UNITS[unit]}` : '')
}

/**
 * A whole number in English, with «and» after the hundreds as on a cheque.
 *
 * @param n A whole number from 0 to `EXACT_WORDS_MAX`.
 * @returns The words.
 * @example englishWords(1234) // 'one thousand two hundred and thirty-four'
 */
export function englishWords(n: number): string {
  if (n === 0) return 'zero'
  const scales: [number, string][] = [
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand']
  ]
  const parts: string[] = []
  let left = n
  for (const [size, name] of scales) {
    const count = Math.floor(left / size)
    if (count) parts.push(`${englishWords(count)} ${name}`)
    left %= size
  }
  if (left) {
    const hundreds = Math.floor(left / 100)
    const rest = left % 100
    const head = hundreds ? `${EN_UNITS[hundreds]} hundred` : ''
    const tail = rest ? englishBelow100(rest) : ''
    // «and» also joins a last two digits to the thousands before them: «one thousand and fifty».
    const joined = head && tail ? `${head} and ${tail}` : head || (parts.length && tail ? `and ${tail}` : tail)
    parts.push(joined)
  }
  return parts.join(' ')
}

/** A number as people write it, read into its sign, integer digits and decimal digits. */
type Parsed = { negative: boolean; integer: string; decimals: string; reading: string }

/**
 * Reads «1234.56», «1.234,56» and «1,234.56». A lone point or comma followed by exactly three digits is a
 * thousands separator; the answer says how the number was read, so a wrong guess is visible.
 *
 * @param text What the model passed.
 * @returns The number split in parts, or an `error` text.
 */
function parseNumber(text: string): Parsed | { error: string } {
  const source = text.trim().replace(/[\s’']/g, '')
  const match = /^([-−+]?)(\d[\d.,]*)$/.exec(source)
  if (!match) return { error: 'Scrivi il numero con le sole cifre, per esempio 1234.56 oppure 1.234,56.' }
  const [, sign, body] = match
  // «0,500» and «0.500» are a decimal, not 500.
  const zeroStart = /^0[.,]\d+$/.test(body)
  const italian = !zeroStart && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(body)
  const english = !zeroStart && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(body)
  const plain = /^\d+([.,]\d+)?$/.exec(body)
  let integer: string
  let decimals = ''
  if (italian) [integer, decimals = ''] = body.replaceAll('.', '').split(',')
  else if (english) [integer, decimals = ''] = body.replaceAll(',', '').split('.')
  else if (plain) [integer, decimals = ''] = body.split(/[.,]/)
  else return { error: 'Numero ambiguo: scrivilo senza separatori delle migliaia, per esempio 1234.56.' }
  const reading = decimals ? `${integer}.${decimals}` : integer
  return { negative: sign === '-' || sign === '−', integer: integer.replace(/^0+(?=\d)/, ''), decimals, reading }
}

/** «uno» as the whole amount becomes «un» before «euro»; a round million is «un milione di euro». */
function italianEuros(n: number): string {
  if (n === 1) return 'un euro'
  return `${italianWords(n)} ${n >= 1e6 && n % 1e6 === 0 ? 'di euro' : 'euro'}`
}

/** The euro amount as a cheque writes it, in either language. */
function euros(parsed: Parsed, english: boolean): WordsAnswer {
  if (parsed.decimals.length > 2) return { errore: 'Gli euro hanno al massimo due decimali (i centesimi).' }
  const whole = Number(parsed.integer)
  const cents = Number(parsed.decimals.padEnd(2, '0'))
  if (english) {
    const euro = `${englishWords(whole)} euro${whole === 1 ? '' : 's'}`
    const lettere = cents ? `${euro} and ${englishWords(cents)} cent${cents === 1 ? '' : 's'}` : euro
    return { lettere, con_cifre: `${euro} and ${String(cents).padStart(2, '0')}/100` }
  }
  const lettere = cents
    ? `${italianEuros(whole)} e ${cents === 1 ? 'un centesimo' : `${italianWords(cents)} centesimi`}`
    : italianEuros(whole)
  return {
    lettere,
    con_cifre: `${italianEuros(whole)} e ${String(cents).padStart(2, '0')}/100`,
    assegno: `${italianWords(whole)}/${String(cents).padStart(2, '0')}`
  }
}

/**
 * A number written in letters, in Italian or English, as a plain number or as a euro amount.
 *
 * @param value The number as the model wrote it: «1234.56», «1.234,56» or «1,234.56».
 * @param language `it` (default) or `en`.
 * @param euro True to write it as money, with the cents.
 * @returns `lettere` and how the number was read, or an `errore` that says what to fix.
 * @example numberInWords('1.234,56', 'it', true) // { lettere: 'milleduecentotrentaquattro euro e cinquantasei centesimi', … }
 */
export function numberInWords(value: unknown, language: unknown, euro: unknown): WordsAnswer {
  const english = language === 'en'
  if (language !== undefined && language !== null && language !== '' && language !== 'it' && language !== 'en')
    return { errore: '«lingua» deve essere it o en.' }
  const parsed = parseNumber(isText(value) ? value : typeof value === 'number' ? String(value) : '')
  if ('error' in parsed) return { errore: parsed.error }
  if (Number(parsed.integer) > EXACT_WORDS_MAX) return { errore: 'Numero troppo grande: arrivo a 999 miliardi.' }
  const asMoney = euro === true || euro === 'true'
  const sign = parsed.negative ? (english ? 'minus ' : 'meno ') : ''
  const answer: WordsAnswer = {
    numero: `${parsed.negative ? '-' : ''}${parsed.reading}`,
    lingua: english ? 'en' : 'it'
  }
  if (asMoney) {
    const money = euros(parsed, english)
    if ('errore' in money) return money
    return { ...answer, ...money, lettere: `${sign}${money.lettere}` }
  }
  if (parsed.decimals.length > EXACT_WORDS_DECIMALS_MAX)
    return { errore: `Al massimo ${EXACT_WORDS_DECIMALS_MAX} cifre decimali.` }
  const words = english ? englishWords : italianWords
  const whole = words(Number(parsed.integer))
  if (!parsed.decimals) return { ...answer, lettere: sign + whole }
  // Leading zeros of the decimals are read one by one («zero zero cinque»), the rest as one number.
  const zeros = /^0*/.exec(parsed.decimals)?.[0].length ?? 0
  const tail = parsed.decimals.slice(zeros)
  const decimals = [...Array.from({ length: zeros }, () => 'zero'), tail ? words(Number(tail)) : ''].filter(Boolean)
  return { ...answer, lettere: `${sign}${whole} ${english ? 'point' : 'virgola'} ${decimals.join(' ')}` }
}

/**
 * Counts what is in a text: words (separated by spaces, as a word processor counts them), characters with
 * and without spaces (letters as people see them, so an accent or an emoji is one), lines and paragraphs.
 *
 * @param text The whole text to count.
 * @returns The counts, or an `errore` for an empty or too long text.
 * @example countText('Ciao  a tutti\n') // { parole: 3, caratteri_con_spazi: 12, … }
 */
export function countText(text: unknown): WordsAnswer {
  if (!isText(text) || !text.trim()) return { errore: 'Manca il testo da contare.' }
  if (text.length > EXACT_TEXT_MAX) return { errore: 'Testo troppo lungo da contare in una volta.' }
  const letters = (value: string): number =>
    typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('it', { granularity: 'grapheme' }).segment(value)].length
      : Array.from(value).length
  const trimmed = text.replace(/\s+$/, '')
  const lines = trimmed.split(/\r?\n/)
  return {
    parole: trimmed.trim().split(/\s+/).length,
    caratteri_con_spazi: letters(trimmed),
    caratteri_senza_spazi: letters(trimmed.replace(/\s/g, '')),
    righe: lines.length,
    righe_non_vuote: lines.filter((line) => line.trim()).length,
    paragrafi: trimmed.split(/\r?\n\s*\r?\n/).filter((part) => part.trim()).length,
    nota: 'Gli a capo e gli spazi in fondo non contano.'
  }
}
