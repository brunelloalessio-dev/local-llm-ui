/**
 * The numbers inside what was said aloud: a dictation may write «milleseicentoquarantotto», «mille seicento quarantotto»
 * or «1648» for the same year. Only whole numbers count: the «venti» of «eventi» or of «ventidue» is not 20. Logic only.
 */
import { englishWords, italianWords } from './exact/words'
import { SPOKEN_NUMBER_DIGITS } from './limits'
import { fold } from './memorySearch'

const IT_UNIT = '(?:uno|due|tre|quattro|cinque|sei|sette|otto|nove)'
const IT_TEEN = '(?:dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette|diciotto|diciannove)'
const IT_TENS = '(?:venti?|(?:tre|quara|cinqua|sessa|setta|otta|nova)nta?)'
const IT_99 = `(?:${IT_TEEN}|${IT_TENS}(?: ?${IT_UNIT}|un)?|${IT_UNIT})`
const IT_999 = `(?:(?:${IT_UNIT} ?)?cento?(?: ?(?:e )?${IT_99})?|${IT_99})`
const ITALIAN = `(?:(?:${IT_999} ?mila|mille)(?: ?(?:e )?${IT_999})?|${IT_999}|zero)`

const EN_UNIT = '(?:one|two|three|four|five|six|seven|eight|nine)'
const EN_TEEN = '(?:ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)'
const EN_TENS = '(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)'
const EN_99 = `(?:${EN_TEEN}|${EN_TENS}(?: ${EN_UNIT})?|${EN_UNIT})`
const EN_999 = `(?:(?:(?:${EN_UNIT}|a) )?hundred(?: (?:and )?${EN_99})?|${EN_99})`
/** A year in two halves: «sixteen forty-eight», «nineteen oh five», «nineteen hundred». */
const EN_YEAR = `(?:${EN_TEEN}|twenty) (?:hundred|oh ${EN_UNIT}|${EN_TEEN}|${EN_TENS}(?: ${EN_UNIT})?)`
const ENGLISH = `(?:${EN_YEAR}|(?:(?:${EN_999}|a) )?thousand(?: (?:and )?${EN_999})?|${EN_999}|zero)`

/** ! The longest number first, and whole words at both ends: a part of a longer number is not a number. */
const NUMBERS = [ITALIAN, ENGLISH].map((number) => new RegExp(`\\b${number}\\b`, 'g'))
/** A number in digits, also with its thousands apart («30.000») or in a word («30mila»). */
const DIGITS = /\d{1,3}(?: ?mila\b|(?:[.,\u00a0\u202f]\d{3})+(?!\d))|\d+/gi

/** The digits of a number written in any of those ways. */
const joined = (written: string): string => written.replace(/\D/g, '') + (/mila$/i.test(written) ? '000' : '')

/**
 * A text with each number in digits alone: «300.000» and «300mila» become «300000».
 *
 * @param text - any text
 * @returns the text, and how each number that changed was written
 */
export function plainNumbers(text: string): { text: string; written: Map<string, string> } {
  const written = new Map<string, string>()
  const plain = text.replace(DIGITS, (found) => {
    const digits = joined(found)
    if (digits !== found) written.set(digits, found)
    return digits
  })
  return { text: plain, written }
}

/**
 * A number in words without what each one writes in a way of its own: accents, spaces, «and», the vowel lost before
 * another («cento otto», «centotto»), «trentun» for «trentuno», «a hundred» for «one hundred».
 */
const compact = (words: string): string =>
  fold(words)
    .replace(/\b(?:and|e)\b/g, '')
    .replace(/[^a-z]+/g, '')
    .replace(/[aio](?=uno|otto|ottanta|un$|unmila)/g, '')
    .replace(/un(?=$|mila)/, 'uno')
    .replace(/^a?(?=hundred|thousand)/, 'one')

/** The ways a number is said, compact: in Italian, in English, and as an English year when it can be one. */
function waysToSay(value: number): string[] {
  const ways = [italianWords(value), englishWords(value)]
  const [first, last] = [Math.floor(value / 100), value % 100]
  if (first >= 10 && first <= 20) {
    const end = last === 0 ? 'hundred' : `${last < 10 ? 'oh ' : ''}${englishWords(last)}`
    ways.push(`${englishWords(first)} ${end}`)
  }
  return ways.map(compact)
}

/**
 * The numbers of a text that were said, in digits or in words, in Italian or English.
 *
 * @param said - what was heard
 * @param expected - the text with the numbers in digits
 * @returns those said, in digits alone, with the zeros the text has in front
 * @example numbersSaid('nel milleseicento quarantotto', 'Nel 1648, a 30 anni') // ['1648']
 */
export function numbersSaid(said: string, expected: string): string[] {
  const plain = fold(said).replace(/[-‐‑]/g, ' ')
  const inWords = new Set(NUMBERS.flatMap((number) => plain.match(number) ?? []).map(compact))
  // «Una», alone, answers «how many?»; in a sentence it is an article.
  if (/^\W*una?\W*$/.test(plain)) inWords.add('uno')
  const inDigits = new Set((said.match(DIGITS) ?? []).map((written) => Number(joined(written))))
  return [...new Set((expected.match(DIGITS) ?? []).map(joined))].filter((digits) => {
    const value = Number(digits)
    if (inDigits.has(value)) return true
    return digits.length <= SPOKEN_NUMBER_DIGITS && waysToSay(value).some((way) => inWords.has(way))
  })
}
