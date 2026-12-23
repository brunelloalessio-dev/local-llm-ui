/**
 * A cell as it is seen in the sheet. The library that reads the file applies its format as an American Excel would:
 * here the signs of the decimals, the short date and the names of the months become those of the language. Logic only.
 */
import type { Lingua } from '../lingue/index'

/**
 * How the library is told to write the short date of the system. ! With its own format the year has two figures, and
 * who was born in 1965 would be born in 2065.
 */
export const SHORT_DATE = 'yyyy-mm-dd'
/** That date, as the library names its format. */
const SYSTEM_DATE = /^(?:m\/d\/yy(?:yy)?|yyyy-mm-dd)$/

/** What is known of a cell: the text already formatted, its format, and its type («n» a number, «d» a date). */
export type RawCell = { w?: string; v?: unknown; z?: string | number; t?: string }

/** English names, long and short, in the place of each month and day. */
const names = (language: Lingua, part: 'month' | 'weekday', width: 'long' | 'short'): string[] => {
  const format = new Intl.DateTimeFormat(language, { [part]: width, timeZone: 'UTC' })
  // 2 January 2028 is a Sunday; the days and the months go on from there.
  return Array.from({ length: part === 'month' ? 12 : 7 }, (_, index) =>
    format.format(part === 'month' ? new Date(Date.UTC(2028, index, 15)) : new Date(Date.UTC(2028, 0, 2 + index)))
  )
}

/** The words of a date in another language: «15 March 2027» becomes «15 marzo 2027». */
function translated(text: string, language: Lingua): string {
  let out = text
  for (const part of ['month', 'weekday'] as const)
    for (const width of ['long', 'short'] as const) {
      const [from, to] = [names('en', part, width), names(language, part, width)]
      const known = new RegExp(`\\b(?:${from.join('|')})\\b`, 'g')
      out = out.replace(known, (word) => to[from.indexOf(word)])
    }
  return out
}

/** Whether a format shows a day or an hour. The words between quotes, and the currency in brackets, are not letters of it. */
const isDate = (format: string): boolean => /[ymdhs]/i.test(format.replace(/"[^"]*"|\[[^\]]*\]|\\.|_.|\*./g, ''))

/**
 * What a cell shows.
 *
 * @param cell - the cell
 * @param language - of the computer
 * @returns its text; empty for an empty cell
 * @example shownCell({ t: 'n', v: 1234.5, w: '€ 1,234.50', z: '"€ "#,##0.00' }, 'it') // '€ 1.234,50'
 */
export function shownCell(cell: RawCell | undefined, language: Lingua): string {
  // An error of the sheet, such as a name not found, is a hole: «#N/A» must not go in a letter.
  if (!cell || cell.t === 'e') return ''
  const text = String(cell.w ?? cell.v ?? '').trim()
  if (cell.t === 'b') return language === 'it' ? (cell.v ? 'VERO' : 'FALSO') : text
  if (cell.t !== 'n') return text
  const format = String(cell.z ?? 'General')
  if (format !== 'General' && isDate(format)) {
    // The short date of the system, read as `SHORT_DATE`: Excel writes it in the order of the computer.
    const [, year, month, day] = SYSTEM_DATE.test(format) ? (/^(\d{4})-(\d\d)-(\d\d)/.exec(text) ?? []) : []
    if (year) return (language === 'it' ? [day, month, year] : [Number(month), Number(day), year]).join('/')
    return language === 'it' ? translated(text, language) : text
  }
  if (language === 'en') return text
  return text.replace(/(\d)([.,])(?=\d)/g, (_all, digit: string, sign: string) => digit + (sign === '.' ? ',' : '.'))
}
