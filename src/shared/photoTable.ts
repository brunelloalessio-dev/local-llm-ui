/**
 * A table photographed, printed or written by hand, that becomes a sheet to correct (23/12/2026). The model copies its
 * cells; the program looks for every number in what the Mac reads on the same line of the photo. Logic only.
 * ! A number that is not found there is in doubt, and says so in amber: never a wrong one passed off as right.
 */
import { SHEET_CELL_MAX, SHEET_COLUMNS_MAX, SHEET_ROWS_MAX, TABLE_NAME_MAX } from './limits'
import { fold } from './memorySearch'
import type { PaperLine } from './paperLines'
import { placesFrom } from './sheetMarks'
import { isObject, oneLine } from './validate'

/** The card under the answer: the cells, heading first, and the places (row, column) of those to check. */
export type PhotoTable = {
  title: string
  rows: string[][]
  doubts: [number, number][]
  /** A line of the photo with numbers is not in the table. */
  missing?: true
}

/** The words that ask for it beside a photo, without going through «Cosa mi è arrivato?». */
const ASKS =
  /(?<!\p{L})(?:trasforma|converti|ricopia|copia|trascrivi|metti|turn|convert|copy|transcribe|put)(?!\p{L})[^\n]{0,60}(?<!\p{L})(?:tabella|foglio(?! di carta)|excel|table|sheet|spreadsheet)(?!\p{L})/iu

/** @param text - what the person wrote @returns whether it asks to make a sheet of a photo */
export const asksTable = (text: string): boolean => ASKS.test(text)

/** Every row as wide as the widest, without the empty ones; null when it is not a table. */
function squared(value: unknown): string[][] | null {
  if (!Array.isArray(value)) return null
  const rows = value
    .slice(0, SHEET_ROWS_MAX - 1)
    .map((row) =>
      (Array.isArray(row) ? row : []).slice(0, SHEET_COLUMNS_MAX - 1).map((cell) => oneLine(cell, SHEET_CELL_MAX))
    )
    .filter((row) => row.some(Boolean))
  const width = Math.max(0, ...rows.map((row) => row.length))
  if (rows.length < 2 || width < 2) return null
  return rows.map((row) => Array.from({ length: width }, (_, column) => row[column] ?? ''))
}

/**
 * Reads what the model copied.
 *
 * @param data - the object it wrote, with `righe`, or `colonne` for the second look
 * @returns the title and the cells, or null when they are not a table
 */
export function tableRead(data: Record<string, unknown> | null): Pick<PhotoTable, 'title' | 'rows'> | null {
  if (!data) return null
  const columns = Array.isArray(data.colonne) ? data.colonne : null
  const longest = columns ? Math.max(0, ...columns.map((column) => (Array.isArray(column) ? column.length : 0))) : 0
  const rows = squared(
    columns
      ? Array.from({ length: Math.min(longest, SHEET_ROWS_MAX) }, (_, row) =>
          columns.map((column) => (Array.isArray(column) ? column[row] : ''))
        )
      : data.righe
  )
  return rows && { title: oneLine(data.titolo, TABLE_NAME_MAX), rows }
}

/**
 * A number however it is written: «1.204,50» and «1204.50» are the same, «1250» and «12,50» are not.
 * ! «1.250» may be a thousand and more, «1,250» one and a bit: with nothing else to tell, each is only like itself.
 *
 * @example numbersIn('3 kg a 12,50 €') // ['3', '12.50']
 */
export function numbersIn(text: string): string[] {
  const found = text.match(/(?:(?<![\p{L}\d])[-−])?\d+(?:[.,:]\d+)*/gu) ?? []
  return found.map((written) => {
    const sign = /^[-−]/.test(written) ? '-' : ''
    const plain = written.replace(/^[-−]/, '')
    const whole = /^(\d{1,3}(?:[.,]\d{3})+)([.,]\d{1,2})?$/.exec(plain)
    if (/^\d{1,3}[.,]\d{3}$/.test(plain)) return sign + plain
    return sign + (whole ? whole[1].replace(/\D/g, '') + (whole[2] ?? '').replace(',', '.') : plain.replace(/,/g, '.'))
  })
}

/** The words of a text of three letters or more, without accents or capitals. */
const wordsIn = (text: string): string[] => fold(text).match(/\p{L}{3,}/gu) ?? []

/** The lines of the photo put in rows, from the top, each from the left: a photo is never quite straight. */
function photoRows(lines: PaperLine[]): string[] {
  const all = lines.map(({ text, box: [x, y, w, h] }) => ({ text, x, middle: x + w / 2, y: y + h / 2, h }))
  if (!all.length) return []
  const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0
  const tall = median(all.map(({ h }) => h))
  // How much a row climbs, from each piece and the nearest one on its right.
  const slopes = all.flatMap((one) => {
    const [next] = all
      .filter((other) => other.middle - one.middle > tall && Math.abs(other.y - one.y) < tall * 0.6)
      .sort((a, b) => a.middle - b.middle)
    return next ? [(next.y - one.y) / (next.middle - one.middle)] : []
  })
  const slope = median(slopes)
  const level = all.map((one) => ({ ...one, y: one.y - slope * one.middle })).sort((a, b) => a.y - b.y)
  const rows: (typeof level)[] = []
  for (const one of level) {
    const row = rows.at(-1)
    if (row && one.y - row.reduce((sum, { y }) => sum + y, 0) / row.length < tall * 0.6) row.push(one)
    else rows.push([one])
  }
  return rows.map((row) =>
    [...row]
      .sort((a, b) => a.x - b.x)
      .map(({ text }) => text)
      .join(' | ')
  )
}

/** How many things two lists share, each counted once. */
function alike(some: string[], others: string[]): number {
  const left = [...others]
  return some.filter((one) => {
    const at = left.indexOf(one)
    return at >= 0 && left.splice(at, 1).length > 0
  }).length
}

/** For each row of the table the row of the photo it comes from, in order, or -1. */
function matched(rows: string[][], seen: string[]): number[] {
  const tokens = (text: string) => [...numbersIn(text), ...wordsIn(text)]
  const there = seen.map(tokens)
  const score = rows.map((row) => {
    const own = tokens(row.join(' | '))
    return there.map((other) => alike(own, other))
  })
  // The best way to walk down both at once: `best[r][s]` is what rows from r and s on can share.
  const best = Array.from({ length: rows.length + 1 }, () => Array<number>(seen.length + 1).fill(0))
  for (let r = rows.length - 1; r >= 0; r -= 1)
    for (let s = seen.length - 1; s >= 0; s -= 1)
      best[r][s] = Math.max(best[r + 1][s], best[r][s + 1], score[r][s] ? score[r][s] + best[r + 1][s + 1] : 0)
  let at = 0
  return rows.map((_, r) => {
    for (let s = at; s < seen.length; s += 1) {
      if (score[r][s] && score[r][s] + best[r + 1][s + 1] === best[r][at]) {
        at = s + 1
        return s
      }
      if (best[r][s + 1] !== best[r][at]) break
    }
    return -1
  })
}

/** Which numbers of a row are not where the photo has them. */
function unsure(own: string[], seen: string[]): boolean[] {
  if (own.length === seen.length) return own.map((number, index) => number !== seen[index])
  // Some are missing on one side: only those in the same order, and not there twice, are sure.
  let from = 0
  return own.map((number) => {
    const at = seen.indexOf(number, from)
    if (at < 0) return true
    from = at + 1
    return own.filter((other) => other === number).length > seen.filter((other) => other === number).length
  })
}

/**
 * The table checked against what the Mac reads on the photo.
 *
 * @param table - what the model copied
 * @param pages - the lines of each photo with their places
 * @returns it, with the cells to check
 */
export function checkedTable(table: Pick<PhotoTable, 'title' | 'rows'>, pages: PaperLine[][]): PhotoTable {
  const seen = pages.flatMap(photoRows)
  const everyWord = new Set(seen.flatMap(wordsIn))
  const places = matched(table.rows, seen)
  const doubts = table.rows.flatMap((row, r): [number, number][] => {
    const there = places[r] < 0 ? [] : numbersIn(seen[places[r]])
    const own = row.map(numbersIn)
    const wrong = unsure(own.flat(), there)
    let at = 0
    return row.flatMap((cell, c): [number, number][] => {
      const mine = wrong.slice(at, (at += own[c].length))
      // An empty cell, or a dash, is in doubt when the photo has more numbers on that line than the table.
      const lost = !own[c].length && !wordsIn(cell).length && there.length > own.flat().length
      const words = own[c].length ? [] : wordsIn(cell)
      const odd = words.length > 0 && !words.some((word) => everyWord.has(word))
      return mine.some(Boolean) || lost || odd ? [[r, c]] : []
    })
  })
  const used = new Set(places)
  const inside = places.filter((place) => place >= 0)
  const [first, last] = [Math.min(...inside), Math.max(...inside)]
  // Above and under the table there may be other words with a number or a day: only a line with as many as a row counts.
  const usual = table.rows.map((row) => row.flatMap(numbersIn).length).sort((a, b) => a - b)[table.rows.length >> 1]
  const like = (line: string) => numbersIn(line.replace(/\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/g, ' ')).length
  const missing = seen.some(
    (line, at) => !used.has(at) && like(line) >= (at > first && at < last ? 1 : Math.max(2, usual))
  )
  return { ...table, doubts, ...(missing && { missing: true as const }) }
}

/**
 * The table checked against a second look by the model, where nothing else reads the photo (Windows).
 *
 * @param table - what it copied by rows
 * @param again - what it copied by columns; null when it could not
 * @returns it, with the cells the two do not agree on
 */
export function twiceTable(
  table: Pick<PhotoTable, 'title' | 'rows'>,
  again: Pick<PhotoTable, 'rows'> | null
): PhotoTable {
  const same = again?.rows.length === table.rows.length && again.rows[0].length === table.rows[0].length
  const plain = (cell: string) => [...numbersIn(cell), ...wordsIn(cell)].join(' ')
  const doubts = table.rows.flatMap((row, r) =>
    row.flatMap((cell, c): [number, number][] =>
      (same ? plain(cell) !== plain(again.rows[r][c]) : /\d/.test(cell)) ? [[r, c]] : []
    )
  )
  return { ...table, doubts }
}

/**
 * The cells for the sheet and for Excel. ! What was read on a photo must not run as a formula; a minus before a number
 * is only a minus.
 */
export const tableGrid = ({ rows }: PhotoTable): string[][] =>
  rows.map((row) => row.map((cell) => (/^(?:[=+@]|[-−](?!\s*\d))/.test(cell) ? `'${cell}` : cell)))

/** What the model finds in the chat of a table, to go on talking about it. */
export const tableForModel = ({ title, rows, doubts }: PhotoTable): string =>
  [
    title,
    ...rows.map((row) => row.join(' | ')),
    doubts.length ? `Celle lette male, da controllare: ${doubts.length}.` : ''
  ]
    .filter(Boolean)
    .join('\n')

/**
 * Checks a saved card.
 *
 * @param value - what the file held
 * @returns it, or undefined when something is wrong
 */
export function photoTableFrom(value: unknown): PhotoTable | undefined {
  const rows = isObject(value) ? squared(value.rows) : null
  if (!isObject(value) || !rows || rows.length !== (value.rows as unknown[]).length) return undefined
  return {
    title: oneLine(value.title, TABLE_NAME_MAX),
    rows,
    doubts: placesFrom(value.doubts, rows),
    ...(value.missing === true && { missing: true as const })
  }
}
