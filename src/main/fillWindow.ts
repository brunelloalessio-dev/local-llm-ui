/**
 * «Riempi un modello»: a Word file with fields and a sheet become a letter for each row.
 *
 * ! Only from the window (IPC, never `operations.ts`): both files are picked, and the letters saved, with the dialogs of
 * the system. Nothing that is already there is written over. No model is asked, and nothing leaves the computer.
 */
import { existsSync } from 'node:fs'
import { readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, type WebContents } from 'electron'
import {
  letterName,
  pairFields,
  planFrom,
  rowsWithHoles,
  valuesOf,
  type FillPlan,
  type FillProblem,
  type FillResult,
  type FillState
} from '../shared/fillTemplate'
import { FILE_MAX, TEMPLATE_ROWS_MAX } from '../shared/limits'
import { filledDocx, filledText, filledTogether, openTemplate, type Template } from '../shared/office/docxFields'
import { computerLanguage, computerTexts } from './language'
import { sheetRows } from './sheetRows'

/** The two files as they were read. A later change on the disk does not reach a work already begun. */
let word: { name: string; path: string; template: Template } | null = null
let sheet: { name: string; columns: string[]; rows: string[][]; numbers: number[]; hidden: number } | null = null
/** Grows each time a file is read. */
let revision = 0

/** The rows without a value in each column. */
const holesOf = ({ columns, rows }: NonNullable<typeof sheet>): number[][] =>
  columns.map((_, column) => rows.flatMap((row, index) => (row[column]?.trim() ? [] : [index])))

/** What the window sees now. */
function state(problem?: FillProblem): FillState {
  return {
    word: word && { name: word.name, fields: word.template.fields, apart: word.template.apart },
    sheet: sheet && {
      name: sheet.name,
      columns: sheet.columns,
      rows: sheet.rows.length,
      empty: holesOf(sheet),
      numbers: sheet.numbers,
      hidden: sheet.hidden
    },
    revision,
    paired: word && sheet ? pairFields(word.template.fields, sheet.columns) : [],
    ...(problem && { problem })
  }
}

/** Shows the dialog of the system for one file. @returns its path, or null */
async function pickFile(window: WebContents, title: string, extensions: string[]): Promise<string | null> {
  const parent = BrowserWindow.fromWebContents(window)
  const options = {
    title,
    properties: ['openFile'] as 'openFile'[],
    filters: [{ name: title, extensions }],
    defaultPath: app.getPath('documents')
  }
  const picked = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  return picked.canceled ? null : (picked.filePaths[0] ?? null)
}

/** Picks and reads the Word file. One that cannot be used leaves the one before. */
async function pickWord(window: WebContents): Promise<FillState> {
  const path = await pickFile(window, computerTexts().fill.pickWordTitle, ['docx'])
  if (!path) return state()
  try {
    if ((await stat(path)).size > FILE_MAX) return state('tooBig')
    const template = await openTemplate(new Uint8Array(await readFile(path)))
    if (!template.fields.length) return state('noFields')
    word = { name: basename(path), path, template }
    revision += 1
    return state()
  } catch {
    return state('unreadable')
  }
}

/** Picks and reads the sheet: its first row holds the names of the columns. */
async function pickSheet(window: WebContents): Promise<FillState> {
  const path = await pickFile(window, computerTexts().fill.pickSheetTitle, ['xlsx', 'xls', 'csv'])
  if (!path) return state()
  try {
    if ((await stat(path)).size > FILE_MAX) return state('tooBig')
    const csv = extname(path).toLowerCase() === '.csv'
    const { rows: read, hidden, cut } = await sheetRows(new Uint8Array(await readFile(path)), csv, computerLanguage())
    const [head = [], ...rows] = read.map(({ cells }) => cells)
    if (!rows.length) return state('noRows')
    if (cut || rows.length > TEMPLATE_ROWS_MAX) return state('tooBig')
    // Columns after the last one with a name, or a value, are only the edge of the sheet.
    const width = Math.max(...[head, ...rows].map((row) => row.map((cell) => cell !== '').lastIndexOf(true) + 1))
    const columns = head.slice(0, width).map((name, index) => name || computerTexts().fill.column(index + 1))
    sheet = { name: basename(path), columns, rows, numbers: read.slice(1).map(({ number }) => number), hidden }
    revision += 1
    return state()
  } catch {
    return state('unreadable')
  }
}

/** A path in a folder that nothing has yet: «Lettera - Anna Verdi (2).docx». */
function freePath(folder: string, name: string, taken: Set<string>): string {
  for (let copy = 1; ; copy += 1) {
    const path = join(folder, `${name}${copy === 1 ? '' : ` (${copy})`}.docx`)
    // Without capitals: two names that differ only in those are one file on Mac and Windows.
    if (taken.has(path.toLowerCase()) || existsSync(path)) continue
    taken.add(path.toLowerCase())
    return path
  }
}

/** Writes one Word with every letter, where the person says. */
async function createTogether(
  window: WebContents,
  { name, path: from, template }: NonNullable<typeof word>,
  values: Map<string, string>[]
): Promise<FillResult> {
  const title = computerTexts().fill
  const options = {
    title: title.saveTitle,
    defaultPath: join(dirname(from), `${basename(name, extname(name))} - ${title.all}.docx`),
    filters: [{ name: 'Word', extensions: ['docx'] }]
  }
  const parent = BrowserWindow.fromWebContents(window)
  const picked = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (picked.canceled || !picked.filePath) return null
  const named = /\.docx$/i.test(picked.filePath) ? picked.filePath : `${picked.filePath}.docx`
  // ! Never over something that is there, the template first of all, even if the dialog was told to.
  const path = existsSync(named) ? freePath(dirname(named), basename(named, extname(named)), new Set()) : named
  await writeFile(path, filledTogether(template, values), { flag: 'wx' })
  return { made: values.length, where: basename(path) }
}

/** Writes a Word for each row in the folder the person picks. */
async function createEach(window: WebContents, rows: string[][], values: Map<string, string>[]): Promise<FillResult> {
  if (!word || !sheet) return null
  const { template, name } = word
  const { columns } = sheet
  const parent = BrowserWindow.fromWebContents(window)
  const options = {
    title: computerTexts().fill.folderTitle,
    message: computerTexts().fill.folderTitle,
    properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[],
    defaultPath: dirname(word.path)
  }
  const picked = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  const folder = picked.filePaths[0]
  if (picked.canceled || !folder) return null
  const taken = new Set<string>()
  let made = 0
  try {
    for (const [index, row] of rows.entries()) {
      const path = freePath(folder, letterName(basename(name, extname(name)), columns, row, index + 1), taken)
      await writeFile(path, filledDocx(template, values[index]), { flag: 'wx' })
      made += 1
    }
  } catch {
    // The disk may be full halfway: what was made is there, and the sheet says how many.
    return { made, where: basename(folder), failed: true }
  }
  return { made, where: basename(folder) }
}

/** The rows a plan uses. */
const rowsFor = ({ sources, skip }: FillPlan, from: NonNullable<typeof sheet>): string[][] => {
  const left = new Set(skip ? rowsWithHoles(sources, holesOf(from)) : [])
  return from.rows.filter((_, index) => !left.has(index))
}

ipcMain.handle('fill:pick-word', (event) => pickWord(event.sender))
ipcMain.handle('fill:pick-sheet', (event) => pickSheet(event.sender))
ipcMain.handle('fill:preview', (_event, planValue: unknown, row: unknown): string => {
  const plan = word && planFrom(planValue, word.template.fields.length)
  const cells = plan && sheet ? rowsFor(plan, sheet)[Number(row)] : undefined
  return word && plan && cells ? filledText(word.template, valuesOf(word.template.fields, plan.sources, cells)) : ''
})
ipcMain.handle('fill:create', async (event, planValue: unknown): Promise<FillResult> => {
  const plan = word && planFrom(planValue, word.template.fields.length)
  if (!word || !sheet || !plan) return null
  const { fields, apart } = word.template
  const rows = rowsFor(plan, sheet)
  if (!rows.length) return null
  const values = rows.map((row) => valuesOf(fields, plan.sources, row))
  try {
    return await (plan.together && !apart
      ? createTogether(event.sender, word, values)
      : createEach(event.sender, rows, values))
  } catch {
    return { made: 0, where: '', failed: true }
  }
})

// ! The files are let go with the sheet: corrected and picked again, they are read again.
ipcMain.on('fill:close', () => {
  word = null
  sheet = null
})
