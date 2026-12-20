/**
 * The figures of an answer about a document that the document does not hold: numbers and dates that
 * appear in no file, message or reading of the chat. A comparison of writing, not a check of facts:
 * a sum the model worked out in its head is listed too, and that is the point of looking.
 * Logic only, with no Electron and no DOM.
 */
import { SUM_VALUES_MAX, UNCHECKED_FIGURE_CHARS, UNCHECKED_FIGURES_MAX } from './limits'
import { MONTH_INDEX } from './monthClose'
import { oneLine } from './validate'

const MONTHS = Object.keys(MONTH_INDEX).join('|')

/** The ways a date is written: «2027-03-15», «15-03-27», «15 marzo 2027», «March 15, 2027». */
const DATE_FORMS = [
  /\b(?<y>\d{4})-(?<m>\d{2})-(?<d>\d{2})\b/g,
  /\b(?<d>\d{1,2})(?<s>[/.-])(?<m>\d{1,2})\k<s>(?<y>\d{4}|\d{2})\b/g,
  // The first day of «dal 15 al 20 marzo»: the month is said once for both.
  new RegExp(
    `(?<!\\d[.,])\\b(?<d>\\d{1,2})(?=\\s*(?:al|e|to|and|-|–)\\s*\\d{1,2}\\s+(?<n>${MONTHS})\\b(?:\\s+(?<y>\\d{4}))?)`,
    'gi'
  ),
  // ! «12,50 marzo» and «marzo 12,50» are a sum next to a month, not a day.
  new RegExp(`(?<!\\d[.,])\\b(?<d>\\d{1,2})(?:\\s?[°º]|st|nd|rd|th)?\\s+(?<n>${MONTHS})\\b(?:\\s+(?<y>\\d{4}))?`, 'gi'),
  new RegExp(`\\b(?<n>${MONTHS})\\s+(?<d>\\d{1,2})(?![.,]?\\d)(?:st|nd|rd|th)?\\b(?:,?\\s+(?<y>\\d{4}))?`, 'gi')
]

/** A number with what says it is money or a share: «€ 1.250», «1,200.50 euro», «22%». */
const NUMBER = /(?<unit>[€$£]\s?)?(?<![\w.,])(?<n>\d+(?:[.,]\d+)*)(?<after>\s?(?:€|%|euro\b|EUR\b|\$|£))?/gi

/**
 * Digits of an answer that are not figures of a document: code, links, page marks, times of day, the
 * numbering of titles and lists, and telephone numbers written in groups.
 */
const NOT_FIGURES = [
  /```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|\[?\b(?:pagina|page|p\.)\s?\d+\]?/gi,
  /\b\d{1,2}:\d{2}\b|\b(?:alle|ore|dalle|at)\s+\d{1,2}\.\d{2}\b/gi,
  /^[ \t#>*-]*(?:\d{1,2}(?:\.\d{1,2})+[.)]?|\d{1,2}[.)])(?=[ \t]+\**\p{Lu})/gmu,
  /\+?\b\d{2,4}(?: \d{2,4}){2,}\b/g
]

/** A date found in a text: as written, and as year, month and day. The year is null when not said. */
type Day = { written: string; year: number | null; month: number; day: number }

/**
 * Takes the dates out of a text, so that their digits are not read again as numbers.
 *
 * @param text - any text
 * @returns the dates, and the text without them
 */
function takeDates(text: string): { days: Day[]; rest: string } {
  const days: Day[] = []
  let rest = text
  for (const form of DATE_FORMS) {
    rest = rest.replace(form, (written, ...args) => {
      const part = args.at(-1) as Record<string, string | undefined>
      const month = part.n ? MONTH_INDEX[part.n.toLowerCase()] + 1 : Number(part.m)
      const day = Number(part.d)
      if (month < 1 || month > 12 || day < 1 || day > 31) return written
      const year = part.y ? Number(part.y) + (part.y.length === 2 ? 2000 : 0) : null
      days.push({ written, year, month, day })
      return ' | '
    })
  }
  return { days, rest }
}

/**
 * What a written number can stand for. «1.250» is a thousand and more in Italian; «1,250» is one and a
 * quarter in Italian and a thousand in English, so it stands for both.
 *
 * @param written - digits with dots and commas
 * @returns the values
 * @example valuesOf('1.847,30') // [1847.3]
 */
function valuesOf(written: string): number[] {
  const parts = written.split(/[.,]/)
  if (parts.length === 1) return [Number(written)]
  const decimal = Number(`${parts.slice(0, -1).join('')}.${parts.at(-1)}`)
  const thousands = /^\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*$/.test(written) ? [Number(parts.join(''))] : []
  const mixed = written.includes('.') && written.includes(',')
  if (mixed) return [decimal]
  return parts.length > 2 ? thousands : [...thousands, decimal]
}

/**
 * Whether a number is worth looking for: money, a share, decimals, or three digits and more. A short
 * count («3 cose») and a bare year are not.
 */
function worthChecking(written: string, marked: boolean): boolean {
  if (marked) return true
  if (/^(?:19|20)\d\d$/.test(written)) return false
  return /[.,]\d/.test(written) || written.length >= 3
}

/** A value as a whole number of cents, so that 950.5 - 850.5 and 100 meet in the same key. */
const cents = (value: number): number => Math.round(value * 100)

/**
 * Whether a figure is the sum or the difference of two numbers the sources hold: «100,0» next to a
 * document that says 950,5 and 850,5 is a conclusion of the model, not an invented number.
 * ! A coincidence can hide a wrong figure, so only two different, non-zero numbers count.
 *
 * @param candidates - the readings of the figure in the answer
 * @param pool - the numbers of the sources, at most `SUM_VALUES_MAX`
 * @param keys - the same numbers in cents, for the lookup
 * @returns true when two of them add up to it or differ by it
 */
function isSumOrGap(candidates: number[], pool: number[], keys: Set<number>): boolean {
  for (const x of candidates) {
    if (!Number.isFinite(x) || x === 0) continue
    for (const a of pool) {
      if (a === 0 || a === x) continue
      // x = a + b, or x = a - b, or x = b - a.
      for (const b of [x - a, a - x]) if (b !== 0 && b !== a && keys.has(cents(b))) return true
    }
  }
  return false
}

/**
 * The figures of the answer that no source holds, and that are not a sum or a gap of two that it holds.
 *
 * @param answer - the answer on screen
 * @param sources - everything the model was given: messages, documents, readings
 * @returns at most `UNCHECKED_FIGURES_MAX` of them, as the answer writes them
 * @example unfoundFigures('Paghi 1.250 €', ['Premio: 480 euro']) // ['1.250 €']
 */
export function unfoundFigures(answer: string, sources: string[]): string[] {
  const known = takeDates(sources.join('\n'))
  const values = new Set([...known.rest.matchAll(/\d+(?:[.,]\d+)*/g)].flatMap((match) => valuesOf(match[0])))
  // «1200,350» in a CSV file is two numbers, not one with decimals.
  for (const match of known.rest.matchAll(/\d+(?:,\d+)+/g)) {
    const parts = match[0].split(',')
    if (parts.length > 2 || parts[1].length > 2) for (const part of parts) values.add(Number(part))
  }
  // «1 250» in a document is one number.
  for (const match of known.rest.matchAll(/\b\d{1,3}(?: \d{3})+\b/g)) values.add(Number(match[0].replace(/ /g, '')))
  const pool = [...values].slice(0, SUM_VALUES_MAX)
  const keys = new Set(pool.map(cents))
  const asked = takeDates(NOT_FIGURES.reduce((text, form) => text.replace(form, ' '), answer))
  const missing: string[] = []
  for (const day of asked.days) {
    const found = known.days.some(
      (other) =>
        other.day === day.day &&
        other.month === day.month &&
        (day.year === null || other.year === null || other.year === day.year)
    )
    if (!found) missing.push(day.written)
  }
  for (const match of asked.rest.matchAll(NUMBER)) {
    const { unit, n, after } = match.groups as Record<string, string | undefined>
    if (!n || !worthChecking(n, Boolean(unit || after))) continue
    const readings = valuesOf(n)
    if (!readings.some((value) => values.has(value)) && !isSumOrGap(readings, pool, keys)) missing.push(match[0].trim())
  }
  return [...new Set(missing)].slice(0, UNCHECKED_FIGURES_MAX)
}

/**
 * The list as it comes back from disk or from a page.
 *
 * @param value - anything
 * @returns the short lines of it, or undefined when there are none
 */
export function readUnchecked(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  const list = value.map((item) => oneLine(item, UNCHECKED_FIGURE_CHARS)).filter(Boolean)
  return list.length ? list.slice(0, UNCHECKED_FIGURES_MAX) : undefined
}
