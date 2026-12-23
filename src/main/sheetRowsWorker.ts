// The thread the sheet of «Riempi un modello» is read in, like the old Office files: a broken or hostile file costs that
// thread, not the window. It answers once with the rows of the first visible sheet that has some.
import { parentPort, workerData } from 'node:worker_threads'
import { read, utils } from 'xlsx'
import { TEMPLATE_COLUMNS_MAX, TEMPLATE_LINES_MAX, TEMPLATE_ROWS_MAX } from '../shared/limits'
import type { Lingua } from '../shared/lingue/index'
import type { NumberedRow, SheetRows } from './sheetRows'
import { SHORT_DATE, shownCell, type RawCell } from '../shared/office/shownCell'

/** The words of a CSV: UTF-8, or the encoding old Windows programs use. */
function csvWords(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** The rows as they are seen, without the empty ones, each with its number in the sheet. */
function rowsOf(bytes: Uint8Array, csv: boolean, language: Lingua): SheetRows {
  // ! A CSV is only text: `raw` keeps «03/04/2027» and «00123» as they are written.
  const book = csv
    ? read(csvWords(bytes), { type: 'string', raw: true })
    : read(bytes, {
        type: 'array',
        cellNF: true,
        cellText: true,
        // Tells which rows are hidden.
        cellStyles: true,
        dateNF: SHORT_DATE,
        sheetRows: TEMPLATE_LINES_MAX
      })
  const hidden = new Set((book.Workbook?.Sheets ?? []).filter((sheet) => sheet.Hidden).map((sheet) => sheet.name ?? ''))
  for (const name of book.SheetNames.filter((one) => !hidden.has(one))) {
    const sheet = book.Sheets[name]
    if (!sheet?.['!ref']) continue
    const area = utils.decode_range(sheet['!ref'])
    const rows: NumberedRow[] = []
    let hiddenRows = 0
    for (let row = area.s.r; row <= area.e.r && rows.length <= TEMPLATE_ROWS_MAX + 1; row += 1) {
      const away = Boolean(sheet['!rows']?.[row]?.hidden)
      const cells: string[] = []
      for (let column = area.s.c; column <= Math.min(area.e.c, area.s.c + TEMPLATE_COLUMNS_MAX - 1); column += 1)
        cells.push(shownCell(sheet[utils.encode_cell({ r: row, c: column })] as RawCell | undefined, language))
      if (!cells.some(Boolean)) continue
      if (away) hiddenRows += 1
      else rows.push({ number: row + 1, cells })
    }
    // ! Cut at the last line looked at, some letters would be missing and nobody would know.
    const cut = area.e.r + 1 >= TEMPLATE_LINES_MAX && (rows.at(-1)?.number ?? 0) > TEMPLATE_LINES_MAX - 50
    if (rows.length > 1) return { rows, hidden: hiddenRows, cut }
  }
  return { rows: [], hidden: 0, cut: false }
}

const { bytes, csv, language } = workerData as { bytes: Uint8Array; csv: boolean; language: Lingua }
try {
  parentPort?.postMessage(rowsOf(bytes, csv, language))
} catch (error) {
  parentPort?.postMessage({ failure: String(error) })
}
