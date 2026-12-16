// The thread an old Word (`.doc`) or Excel (`.xls`) file is read in, so that a broken or hostile file never
// stops the window or the phones: it gets the bytes once, answers once with the text, and is thrown away.
import { parentPort, workerData } from 'node:worker_threads'
import WordExtractor from 'word-extractor'
import { read, utils, type WorkSheet } from 'xlsx'
import { OLD_OFFICE_MERGED_CELLS_MAX } from '../shared/limits'

/** Most rows read from one sheet: a file may claim millions. */
const ROWS_MAX = 20_000

/**
 * A titled block at the end of the text, or nothing when it is empty.
 *
 * @param title - the name of the part
 * @param text - its text
 * @returns the block
 */
const section = (title: string, text: string): string[] => (text.trim() ? [`— ${title} —\n${text.trim()}`] : [])

/**
 * The text of an old Word file, laid out like a `.docx`: the body, then headers, footers, notes, comments
 * and text boxes in their own blocks.
 *
 * @param bytes - the file
 * @returns the text
 */
async function docText(bytes: Buffer): Promise<string> {
  const document = await new WordExtractor().extract(bytes)
  return [
    ...(document.getBody().trim() ? [document.getBody().trim()] : []),
    ...section('Intestazione', document.getHeaders({ includeFooters: false })),
    ...section('Piè di pagina', document.getFooters()),
    ...section('Note', document.getFootnotes()),
    ...section('Note di chiusura', document.getEndnotes()),
    ...section('Commenti', document.getAnnotations()),
    ...section('Riquadri e grafici', document.getTextboxes({ includeHeadersAndFooters: false, includeBody: true }))
  ].join('\n\n')
}

/** Cells filled from merged areas so far, over all the sheets of the file. */
let filled = 0

/**
 * Repeats the value of each merged area in its other cells, as the `.xlsx` reader does. Only the value is
 * copied, not the notes of the cell, and the filling stops at `OLD_OFFICE_MERGED_CELLS_MAX` cells in all:
 * a file with huge areas is then read as it is, rather than not at all.
 *
 * @param sheet - the sheet, changed in place
 */
function fillMerged(sheet: WorkSheet): void {
  for (const merge of (sheet['!merges'] ?? []).slice(0, 2000)) {
    const first = sheet[utils.encode_cell(merge.s)] as { v?: unknown; w?: string; t?: string } | undefined
    if (first?.v === undefined) continue
    for (let row = merge.s.r; row <= Math.min(merge.e.r, merge.s.r + ROWS_MAX); row += 1)
      for (let column = merge.s.c; column <= Math.min(merge.e.c, merge.s.c + 50); column += 1) {
        if (filled >= OLD_OFFICE_MERGED_CELLS_MAX) return
        const address = utils.encode_cell({ r: row, c: column })
        if (sheet[address]) continue
        sheet[address] = { v: first.v, w: first.w, t: first.t ?? 's' }
        filled += 1
      }
  }
}

/**
 * The text of an old Excel file, laid out like an `.xlsx`: one block per sheet, the hidden ones last and
 * marked, with the notes of the cells after each sheet.
 *
 * @param bytes - the file
 * @returns the text
 */
function xlsText(bytes: Buffer): string {
  const book = read(bytes, { type: 'buffer', sheetRows: ROWS_MAX, cellHTML: false, cellStyles: false })
  const hidden = new Set((book.Workbook?.Sheets ?? []).filter((sheet) => sheet.Hidden).map((sheet) => sheet.name ?? ''))
  const names = [
    ...book.SheetNames.filter((name) => !hidden.has(name)),
    ...book.SheetNames.filter((name) => hidden.has(name))
  ]
  const blocks: string[] = []
  for (const name of names.slice(0, 100)) {
    const sheet = book.Sheets[name]
    if (!sheet) continue
    fillMerged(sheet)
    const body = utils.sheet_to_csv(sheet, { FS: '\t', blankrows: false }).trim()
    const comments = Object.entries(sheet)
      .filter(([address, cell]) => !address.startsWith('!') && Array.isArray((cell as { c?: unknown }).c))
      .slice(0, 500)
      .map(([address, cell]) => {
        const notes = (cell as { c: { a?: string; t?: string }[] }).c
        return notes.map(
          (note) => `${address}${note.a ? ` (${note.a})` : ''}: ${(note.t ?? '').replace(/\s+/g, ' ').trim()}`
        )
      })
      .flat()
    if (!body && !comments.length) continue
    const title = hidden.has(name) ? `Foglio nascosto «${name}»` : `Foglio «${name}»`
    blocks.push(`${title}\n${body}${comments.length ? `\nCommenti del foglio:\n${comments.join('\n')}` : ''}`)
  }
  return blocks.join('\n\n')
}

const { bytes, extension } = workerData as { bytes: Uint8Array; extension: 'doc' | 'xls' }
const file = Buffer.from(bytes)
void (extension === 'doc' ? docText(file) : Promise.resolve().then(() => xlsText(file))).then(
  (text) => parentPort?.postMessage({ text }),
  (error: unknown) => parentPort?.postMessage({ failure: String(error) })
)
