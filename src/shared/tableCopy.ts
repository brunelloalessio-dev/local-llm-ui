/**
 * Keeps a cell from running as a formula once pasted: an answer can quote a web page, and
 * `=…` in a spreadsheet can send data out. Signed numbers stay numbers.
 *
 * @param cell The text of a cell.
 * @returns The same text, with an apostrophe in front if a spreadsheet would calculate it.
 */
function inert(cell: string): string {
  return /^"*[=@]|^"+[+-]|^[+-](?![\d\s.,€$£%]*$)/.test(cell) ? `'${cell}` : cell
}

/** The cells as they leave the app: one line each, and nothing a spreadsheet would calculate. */
function cleanRows(rows: string[][]): string[][] {
  return rows.map((row) => row.map((cell) => inert(cell.replace(/\s+/g, ' ').trim())))
}

/**
 * A table as a `.csv` file. Spreadsheets in Italian expect a semicolon, because the comma is the decimal mark.
 * The mark at the start tells Excel the file is UTF-8.
 *
 * @param rows The cells of each row, headings first.
 * @param separator What stands between two cells.
 * @returns The content of the file.
 * @example tableCsv([['Mese', 'Spesa']], ';') // '\uFEFFMese;Spesa\r\n'
 */
export function tableCsv(rows: string[][], separator: ';' | ','): string {
  /** Quotes a cell that would otherwise be read as two. */
  const quote = (cell: string) =>
    cell.includes(separator) || cell.includes('"') ? `"${cell.replace(/"/g, '""')}"` : cell
  const lines = cleanRows(rows).map((row) => row.map(quote).join(separator))
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

/**
 * A table in the two forms put on the clipboard: HTML, which spreadsheets and documents
 * paste into cells, and text with tabs for everything else.
 *
 * @param rows The cells of each row, headings first.
 * @returns `html` and `text`.
 * @example tableClipboard([['Mese', 'Spesa']]).text // 'Mese\tSpesa'
 */
export function tableClipboard(rows: string[][]): { html: string; text: string } {
  const clean = cleanRows(rows)
  /** Keeps the text of a cell from being read as HTML. */
  const escape = (cell: string) => cell.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const body = clean.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')
  return {
    html: `<meta charset="utf-8"><table>${body}</table>`,
    text: clean.map((row) => row.join('\t')).join('\n')
  }
}
