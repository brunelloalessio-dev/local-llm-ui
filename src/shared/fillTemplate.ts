/**
 * «Riempi un modello» (23/12/2026): a Word file with fields, and a sheet with a row for each letter. The program pairs
 * fields and columns by their names, never the model. Logic only.
 */
import { fieldKey } from './office/docxFields'
import { TEMPLATE_VALUE_MAX } from './limits'
import { boundedText, isObject, isText } from './validate'

/** Where the value of a field comes from: a column, the same words for every row, or nothing (it stays as written). */
export type FieldSource = { column: number } | { text: string } | null

/** What the window sees of the two files. The rows stay in the computer's main process. */
export type FillState = {
  word: { name: string; fields: string[]; apart: boolean } | null
  sheet: {
    name: string
    columns: string[]
    rows: number
    /** The number of each row in the sheet. */ numbers: number[]
    /** Rows hidden, or filtered away, in the sheet: they get no letter. */ hidden: number
    /** The rows without a value, by column, from 0. */ empty: number[][]
  } | null
  /** Grows each time a file is read: the same number means the same files. */
  revision: number
  /** What the program paired, field by field. */
  paired: FieldSource[]
  problem?: FillProblem
}

export type FillProblem = 'unreadable' | 'noFields' | 'noRows' | 'tooBig'

/** What to make: how each field is filled, whether rows with a hole are left out, and one file or many. */
export type FillPlan = { sources: FieldSource[]; skip: boolean; together: boolean }

/** How it ended: how many letters were made, and where. Nothing when the dialog was closed. */
export type FillResult = { made: number; where: string; failed?: true } | null

/** Only the window: the files are picked and saved with the dialogs of the system. */
export type FillApi = {
  fill?: {
    pickWord: () => Promise<FillState>
    pickSheet: () => Promise<FillState>
    /** The words of the letter of a row, from 0. */
    preview: (plan: FillPlan, row: number) => Promise<string>
    create: (plan: FillPlan) => Promise<FillResult>
    /** The sheet was closed: the files are let go, and read again the next time. */
    close: () => void
  }
}

const wordsOf = (name: string): string[] => fieldKey(name).match(/[\p{L}\p{N}]+/gu) ?? []

/** Words that say too little to pair two names: «Data scadenza» is not «Data nascita». */
const VAGUE = new Set('data numero codice tipo date number code type nome name'.split(' '))

/** How well a column answers a field, from 0. */
function likeness(field: string, column: string): number {
  if (fieldKey(field) === fieldKey(column)) return 100
  const [asked, there] = [wordsOf(field), wordsOf(column)]
  if (!asked.length || !there.length) return 0
  // «Quota» and «Quota 2027», «Nome» and «Nome e cognome»: all the words of one are in the other.
  // ! Not for «Data» alone: with «Data nascita» only, the day of the letter would be a birthday.
  const vague = (words: string[]) => words.every((word) => VAGUE.has(word) && !/^(?:nome|name)$/.test(word))
  if (!vague(asked) && asked.every((word) => there.includes(word))) return 80 - there.length
  if (!there.every((word) => VAGUE.has(word)) && there.every((word) => asked.includes(word))) return 60 - asked.length
  // «Scadenza» and «Data scad.»: the same beginning, long enough not to be chance.
  const near = asked.some(
    (word) =>
      !VAGUE.has(word) &&
      there.some(
        (other) => Math.min(word.length, other.length) >= 4 && (word.startsWith(other) || other.startsWith(word))
      )
  )
  return near ? 30 : 0
}

/**
 * Pairs each field with the column that looks most like it. What is not sure is left to the person: «Data» with «Data
 * nascita» and «Data iscrizione» would be a guess, and so would «Nome» and «Cognome» both from «Nome e cognome», which
 * would write the name twice.
 *
 * @param fields - of the Word file
 * @param columns - of the sheet
 * @returns where each field is taken from
 */
export function pairFields(fields: string[], columns: string[]): FieldSource[] {
  const found = fields.map((field) => {
    const scores = columns.map((column) => likeness(field, column))
    const best = Math.max(0, ...scores)
    // «Nome e cognome» with a column for each: either of them alone would write half of the name.
    const asked = wordsOf(field)
    const halves = columns.filter(
      (column) => wordsOf(column).length && wordsOf(column).every((word) => asked.includes(word))
    )
    const clear = scores.filter((score) => score === best).length === 1 && (best === 100 || halves.length < 2)
    const column = best > 0 && clear ? scores.indexOf(best) : -1
    return { column, sure: best === 100 }
  })
  return found.map(({ column, sure }) => {
    const shared = found.filter((other) => other.column === column).length > 1
    return column >= 0 && (sure || !shared) ? { column } : null
  })
}

/** The rows that miss something, from 0: a hole in a column that is used. */
export const rowsWithHoles = (sources: FieldSource[], empty: number[][]): number[] =>
  [...new Set(sources.flatMap((source) => (source && 'column' in source ? (empty[source.column] ?? []) : [])))].sort(
    (a, b) => a - b
  )

/**
 * The values of a row. ! A hole has none: the field stays written in the letter, where it is seen, and is never a blank.
 *
 * @param fields - of the Word file
 * @param sources - where each one is taken from
 * @param row - the cells
 * @returns the values, by `fieldKey`
 */
export const valuesOf = (fields: string[], sources: FieldSource[], row: string[]): Map<string, string> =>
  new Map(
    fields.flatMap((field, index): [string, string][] => {
      const source = sources[index]
      const value = !source ? '' : 'column' in source ? (row[source.column] ?? '') : source.text
      return value.trim() ? [[fieldKey(field), value]] : []
    })
  )

/** Names Windows keeps for itself. */
const RESERVED = /^(?:con|prn|aux|nul|com\d|lpt\d)$/i

/**
 * The name of the file of a row: that of the template with who the letter is for.
 *
 * @param template - the name of the Word file, without its ending
 * @param columns - of the sheet
 * @param row - the cells
 * @param number - of the row, from 1: used when no cell can name it
 * @returns the name without its ending, good on Mac and Windows
 */
export function letterName(template: string, columns: string[], row: string[], number: number): string {
  /** The first cell with something, among the columns with one of these names. */
  const named = (pattern: RegExp) =>
    columns.findIndex((column, index) => pattern.test(fieldKey(column)) && row[index]?.trim())
  const [first, last] = [named(/^(?:nome|name|first name)$/), named(/^(?:cognome|surname|last name)$/)]
  const full = named(/nome|name|ragione sociale|societa|company|cliente|socio|customer/)
  const who =
    first >= 0 && last >= 0 ? `${row[first]} ${row[last]}` : (row[full] ?? row.find((cell) => cell.trim()) ?? '')
  const clean = who
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .replace(/[. ]+$/, '')
  return `${template} - ${clean && !RESERVED.test(clean) ? clean : number}`
}

/** Reads what to make, sent by the window and not trusted. @param fields - how many fields there are */
export function planFrom(value: unknown, fields: number): FillPlan | null {
  if (!isObject(value) || !Array.isArray(value.sources) || value.sources.length !== fields) return null
  const sources = value.sources.map((source): FieldSource => {
    if (!isObject(source)) return null
    if (Number.isInteger(source.column) && Number(source.column) >= 0) return { column: Number(source.column) }
    return isText(source.text) ? { text: boundedText(source.text, TEMPLATE_VALUE_MAX) } : null
  })
  return { sources, skip: value.skip === true, together: value.together === true }
}
