/**
 * Exact sums on the columns of a spreadsheet. The model only says which column, which rows and
 * what to compute; the numbers are read and added here, from the text of the file.
 */
import { parseCsv } from './exact/formats'
import { SHEET_CHART_LINE_MAX, SHEET_CHART_ROWS_MAX, SHEET_GROUPS_MAX, SHEET_HEADERS_MAX } from './limits'
import { cutText } from './validate'

/** A spreadsheet the model may ask about: an Excel file as `officeText` writes it, or a CSV. */
export type SheetFile = { name: string; text: string; cut: boolean }

/** What can be computed. */
export const SHEET_OPERATIONS = ['somma', 'conta', 'media', 'minimo', 'massimo'] as const

export type SheetOperation = (typeof SHEET_OPERATIONS)[number]

/** What the model asked for, already checked as text. */
export type SheetQuestion = {
  column: string
  operation: SheetOperation
  contains: string
  /** Another column: one result for each of its values (by month for a date). */
  by?: string
  /** For a chart: every group is kept, each with the text of its rows. */
  keepRows?: boolean
}

/** One group of a result asked «per» another column. */
export type SheetGroup = { name: string; value: number | null; rows: number; lines?: string[] }

/** The result on one sheet: the number, or null when no cell of the column held one. */
export type SheetResult = {
  file: string
  /** The name of the sheet, empty for a CSV. */
  sheet: string
  value: number | null
  /** Rows counted, rows left out because the cell is not a number, and total rows left out. */
  rows: number
  skipped: number
  totals: number
  cut: boolean
  /** The result for each value of the column asked «per», in the order they first appear. */
  groups?: SheetGroup[]
  /** Groups beyond `SHEET_GROUPS_MAX`, not shown. */
  groupsLeft?: number
  /** The column asked «per» is not on this sheet. */
  byMissing?: true
}

/** Whether a file is read as a spreadsheet: by its name, or because its text starts as a workbook's. */
export const isSheetFile = (name: string, text: string): boolean =>
  /\.(xlsx|csv)$/i.test(name) || text.startsWith('Foglio «')

/** Lower case, no accents, one space. */
const plain = (value: string): string =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** A sheet as rows of cells. `italian` says how «1.500» is read: 1500 in a CSV, 1.5 in an Excel cell. */
export type Sheet = { name: string; rows: string[][]; italian: boolean }

/**
 * The sheets of a file. Hidden sheets, notes on cells and charts are left out.
 *
 * @param file - the spreadsheet
 * @returns its sheets
 */
export function sheetsOf(file: SheetFile): Sheet[] {
  if (!file.text.startsWith('Foglio ')) {
    const first = file.text.slice(0, file.text.indexOf('\n') + 1) || file.text
    const separator = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ','
    return [{ name: '', rows: parseCsv(file.text, separator).rows, italian: true }]
  }
  const sheets: Sheet[] = []
  let current: Sheet | null = null
  for (const line of file.text.split('\n')) {
    const title = /^Foglio( nascosto)? «(.*)»$/.exec(line)
    if (title) {
      current = title[1] ? null : { name: title[2], rows: [], italian: false }
      if (current) sheets.push(current)
    } else if (line === 'Commenti del foglio:' || line === '— Grafici —') current = null
    else if (current && line.trim()) current.rows.push(line.split('\t'))
  }
  return sheets
}

/**
 * The number written in a cell.
 *
 * @param cell - its text: «1847.3», «1.847,30 €», «€ 12»
 * @param italian - «1.500» is fifteen hundred, as typed by hand; an Excel number is read as stored
 * @returns the number, or null for a word, a date, a percentage or an empty cell
 */
export function cellNumber(cell: string, italian: boolean): number | null {
  const text = cell.replace(/€|\$|£|\bEUR\b|\beuro\b/gi, '').replace(/\s/g, '')
  if (!italian && /^-?\d+(\.\d+)?(e-?\d+)?$/i.test(text)) return Number(text)
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text) || /^-?\d+,\d+$/.test(text))
    return Number(text.replace(/\./g, '').replace(',', '.'))
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return Number(text.replace(/,/g, ''))
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null
}

/**
 * Where the column is: the first row with a cell of that name, or else holding it.
 *
 * @param rows - the sheet
 * @param column - the name asked for
 * @returns the header row and the column, or null
 */
function findColumn(rows: string[][], column: string): { row: number; at: number } | null {
  const wanted = plain(column)
  if (!wanted) return null
  for (const matches of [(cell: string) => cell === wanted, (cell: string) => cell.includes(wanted)])
    for (const [row, cells] of rows.entries()) {
      const at = cells.findIndex((cell) => matches(plain(cell)))
      if (at >= 0) return { row, at }
    }
  return null
}

/** A row that sums the others: counting it would double the result. */
const isTotal = (cells: string[]): boolean => cells.some((cell) => /^(sub)?totale?\b/i.test(cell.trim()))

/**
 * Puts the numbers together.
 *
 * @param values - the numbers of the rows, at least one
 * @param operation - what to compute
 * @returns the result, without the leftovers of binary fractions
 */
function compute(values: number[], operation: SheetOperation): number {
  const sum = values.reduce((total, value) => total + value, 0)
  const result =
    operation === 'somma'
      ? sum
      : operation === 'media'
        ? sum / values.length
        : operation === 'minimo'
          ? values.reduce((low, value) => Math.min(low, value))
          : operation === 'massimo'
            ? values.reduce((high, value) => Math.max(high, value))
            : values.length
  return Number(result.toFixed(6))
}

/**
 * The result on one sheet.
 *
 * @param sheet - its rows
 * @param question - what was asked
 * @returns the numbers of the result, or null when the sheet has no such column
 */
function onSheet(sheet: Sheet, question: SheetQuestion) {
  const found = findColumn(sheet.rows, question.column)
  if (!found) return null
  const words = plain(question.contains).split(' ').filter(Boolean)
  const by = question.by ? findColumn(sheet.rows, question.by) : null
  const members = new Map<string, number[]>()
  const lines = new Map<string, string[]>()
  /** Puts a row in its group, when a «per» column was found. */
  const join = (cells: string[], value: number) => {
    if (!by) return
    const name = groupName(cells[by.at] ?? '')
    if (question.keepRows) keepLine(lines, name, cells)
    const group = members.get(name)
    if (group) group.push(value)
    else members.set(name, [value])
  }
  const values: number[] = []
  let rows = 0
  let skipped = 0
  let totals = 0
  for (const cells of sheet.rows.slice(found.row + 1)) {
    // «2026-11» must find «15/11/2026», as a bank's CSV writes it.
    const text = cells.join(' ')
    const iso = [...text.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/g)].map(
      (date) => `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`
    )
    const line = plain([text, ...iso].join(' '))
    if (!words.every((word) => line.includes(word))) continue
    if (isTotal(cells)) {
      totals++
      continue
    }
    const cell = cells[found.at]?.trim() ?? ''
    // Counting counts every written cell, a word included.
    if (question.operation === 'conta') {
      if (cell) {
        rows++
        join(cells, 0)
      }
      continue
    }
    const value = cellNumber(cell, sheet.italian)
    if (value === null) skipped++
    else {
      values.push(value)
      join(cells, value)
    }
  }
  const grouped = question.by
    ? by
      ? {
          groups: question.keepRows
            ? groupResults(members, question.operation, Infinity).map((group) => ({
                ...group,
                lines: lines.get(group.name) ?? []
              }))
            : groupResults(members, question.operation),
          ...(!question.keepRows && members.size > SHEET_GROUPS_MAX
            ? { groupsLeft: members.size - SHEET_GROUPS_MAX }
            : {})
        }
      : { byMissing: true as const }
    : {}
  if (question.operation === 'conta') return { value: rows, rows, skipped, totals, ...grouped }
  const value = values.length ? compute(values, question.operation) : null
  return { value, rows: values.length, skipped, totals, ...grouped }
}

/** Keeps the text of a row for the chart, up to `SHEET_CHART_ROWS_MAX` in each group. */
function keepLine(lines: Map<string, string[]>, group: string, cells: string[]): void {
  const kept = lines.get(group) ?? []
  if (kept.length >= SHEET_CHART_ROWS_MAX) return
  kept.push(
    cutText(
      cells
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join(' · '),
      SHEET_CHART_LINE_MAX
    )
  )
  lines.set(group, kept)
}

/**
 * The name of the group a row goes in: the text of its cell, or the month of a date.
 *
 * @param cell - the cell of the column asked «per»
 * @returns the name, such as «Auto» or «2026-11»
 */
function groupName(cell: string): string {
  const text = cell.trim()
  const dayFirst = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(text)
  if (dayFirst) return `${dayFirst[3]}-${dayFirst[2].padStart(2, '0')}`
  const yearFirst = /^(\d{4})-(\d{2})-\d{2}/.exec(text)
  if (yearFirst) return `${yearFirst[1]}-${yearFirst[2]}`
  return text || '—'
}

/**
 * The results group by group.
 *
 * @param members - for each group, the numbers (or, when counting, one zero per written cell)
 * @param operation - what to compute
 * @param max - how many groups at most
 * @returns one result per group
 */
function groupResults(
  members: Map<string, number[]>,
  operation: SheetOperation,
  max: number = SHEET_GROUPS_MAX
): SheetGroup[] {
  return [...members].slice(0, max).map(([name, values]) => ({
    name,
    value: operation === 'conta' ? values.length : values.length ? compute(values, operation) : null,
    rows: values.length
  }))
}

/**
 * The result on every sheet that has the column, one by one: a summary sheet added to its
 * details would count everything twice.
 *
 * @param files - the spreadsheets to look in
 * @param question - what was asked
 * @returns one result per sheet with the column, empty when none has it
 */
export function sheetResults(files: SheetFile[], question: SheetQuestion): SheetResult[] {
  return files.flatMap((file) =>
    sheetsOf(file).flatMap((sheet) => {
      const result = onSheet(sheet, question)
      return result ? [{ file: file.name, sheet: sheet.name, cut: file.cut, ...result }] : []
    })
  )
}

/**
 * The names of the columns of a sheet.
 *
 * @param sheet - its rows
 * @returns the first row with more than one word in it: titles above the table have one cell
 */
const headersOf = (sheet: Sheet): string[] =>
  (sheet.rows.find((cells) => cells.filter((cell) => cell.trim()).length > 1) ?? sheet.rows[0] ?? [])
    .map((cell) => cell.trim())
    .filter(Boolean)
    .slice(0, SHEET_HEADERS_MAX)

/** The names of the columns of some spreadsheets, each once. */
export const sheetHeaders = (files: SheetFile[]): string[] => [
  ...new Set(files.flatMap((file) => sheetsOf(file).flatMap(headersOf)))
]

/**
 * The likely header rows, to tell the model which columns there are.
 *
 * @param files - the spreadsheets
 * @returns one line per sheet, such as `«spese.xlsx», foglio «2026»: Data | Voce | Importo`
 */
export function sheetColumns(files: SheetFile[]): string {
  return files
    .flatMap((file) =>
      sheetsOf(file).map((sheet) => {
        const where = sheet.name ? `, foglio «${sheet.name}»` : ''
        return `«${file.name}»${where}: ${headersOf(sheet).join(' | ')}`
      })
    )
    .join('\n')
}
