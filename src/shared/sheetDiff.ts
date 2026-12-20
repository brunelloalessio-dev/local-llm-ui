/**
 * What changed between two spreadsheets, cell by cell, computed here and not by the model: the model only
 * shows the table. Rows are matched by the text of their first column when it is different on every row of
 * both files, otherwise by their place. Logic only, with no Electron and no DOM.
 */
import { SHEET_DIFF_MAX } from './limits'
import { sheetsOf, type Sheet, type SheetFile } from './sheetSum'

/** One change: a cell, a row that is new or gone, or a whole sheet. */
export type SheetChange = { sheet: string; row: string; column: string; before: string; after: string }

/** The changes, and how many more there were beyond the table. */
export type SheetDiff = { changes: SheetChange[]; more: number }

/** The letter of a column: 0 is A, 26 is AA. */
function letter(index: number): string {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  return name
}

/** Whether the first column names the rows: filled, and different on every row. */
function keyed(rows: string[][]): boolean {
  const keys = rows.map((row) => (row[0] ?? '').trim())
  return rows.length > 0 && keys.every(Boolean) && new Set(keys).size === keys.length
}

/**
 * The names of the columns that changed: they are the first row of the text, so they are row 1.
 *
 * @param before - the sheet of the first file
 * @param after - the sheet of the second file
 * @returns one change for each column whose name is different
 */
function headerChanges(before: Sheet, after: Sheet): SheetChange[] {
  const out: SheetChange[] = []
  const a = before.rows[0] ?? []
  const b = after.rows[0] ?? []
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const was = (a[index] ?? '').trim()
    const now = (b[index] ?? '').trim()
    if (was !== now)
      out.push({ sheet: after.name, row: '1', column: letter(index), before: was || '—', after: now || '—' })
  }
  return out
}

/**
 * The changes between two sheets with the same name.
 *
 * @param before - the sheet of the first file
 * @param after - the sheet of the second file
 * @returns the changes, in the order of the second file, the rows that are gone last
 */
function sheetChanges(before: Sheet, after: Sheet): SheetChange[] {
  const out: SheetChange[] = []
  const head = (index: number) => (after.rows[0]?.[index] || before.rows[0]?.[index] || '').trim() || letter(index)
  const headChanges = headerChanges(before, after)
  const old = before.rows.slice(1)
  const now = after.rows.slice(1)
  const byKey = keyed(old) && keyed(now)
  const find = (row: string[], at: number) => (byKey ? old.find((item) => item[0].trim() === row[0].trim()) : old[at])
  const label = (row: string[], at: number) => (byKey ? row[0].trim() : `${at + 2}`)
  now.forEach((row, at) => {
    const was = find(row, at)
    if (!was) {
      out.push({ sheet: after.name, row: label(row, at), column: '—', before: '—', after: row.join(' · ') })
      return
    }
    for (let index = 0; index < Math.max(row.length, was.length); index++) {
      const a = (was[index] ?? '').trim()
      const b = (row[index] ?? '').trim()
      if (a !== b)
        out.push({ sheet: after.name, row: label(row, at), column: head(index), before: a || '—', after: b || '—' })
    }
  })
  old.forEach((row, at) => {
    const stays = byKey ? now.some((item) => item[0].trim() === row[0].trim()) : at < now.length
    if (!stays)
      out.push({
        sheet: after.name,
        row: byKey ? row[0].trim() : `${at + 2}`,
        column: '—',
        before: row.join(' · '),
        after: '—'
      })
  })
  return [...headChanges, ...out]
}

/**
 * Compares two spreadsheets. Sheets are matched by name; a workbook or a CSV with one sheet each is
 * compared whatever the names are.
 *
 * @param first - the older file
 * @param second - the newer file
 * @returns the changes, at most `SHEET_DIFF_MAX`, and how many were left out
 */
export function diffSheets(first: SheetFile, second: SheetFile): SheetDiff {
  const a = sheetsOf(first)
  const b = sheetsOf(second)
  const all: SheetChange[] = []
  const pairs =
    a.length === 1 && b.length === 1
      ? [[a[0], b[0]]]
      : b.map((sheet) => [a.find((item) => item.name === sheet.name), sheet])
  for (const [was, now] of pairs) {
    if (was && now) all.push(...sheetChanges(was, now))
    else if (now) all.push({ sheet: now.name, row: '—', column: '—', before: '—', after: 'foglio nuovo' })
  }
  for (const sheet of a)
    if (a.length + b.length > 2 && !b.some((item) => item.name === sheet.name))
      all.push({ sheet: sheet.name, row: '—', column: '—', before: 'foglio tolto', after: '—' })
  return { changes: all.slice(0, SHEET_DIFF_MAX), more: Math.max(0, all.length - SHEET_DIFF_MAX) }
}

/** A cell of the table: no line breaks, and the bar that would split the column escaped. */
const cell = (text: string): string => text.replace(/\s+/g, ' ').replace(/\|/g, '\\|')

/**
 * The changes as a Markdown table, for the model to show as it is.
 *
 * @param diff - the changes
 * @returns the table, or «nessuna differenza» when nothing changed
 */
export function diffTable(diff: SheetDiff): string {
  if (!diff.changes.length) return 'Nessuna differenza tra i due fogli.'
  const rows = diff.changes.map(
    (c) => `| ${[c.sheet || '—', c.row, c.column, c.before, c.after].map(cell).join(' | ')} |`
  )
  const more = diff.more ? `\n…e altre ${diff.more} differenze non scritte.` : ''
  return `| Foglio | Riga | Colonna | Prima | Dopo |\n| --- | --- | --- | --- | --- |\n${rows.join('\n')}${more}`
}
