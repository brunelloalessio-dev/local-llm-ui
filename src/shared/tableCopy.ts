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

/**
 * A table in the two forms put on the clipboard: HTML, which spreadsheets and documents
 * paste into cells, and text with tabs for everything else.
 *
 * @param rows The cells of each row, headings first.
 * @returns `html` and `text`.
 * @example tableClipboard([['Mese', 'Spesa']]).text // 'Mese\tSpesa'
 */
export function tableClipboard(rows: string[][]): { html: string; text: string } {
  const clean = rows.map((row) => row.map((cell) => inert(cell.replace(/\s+/g, ' ').trim())))
  /** Keeps the text of a cell from being read as HTML. */
  const escape = (cell: string) => cell.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const body = clean.map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')
  return {
    html: `<meta charset="utf-8"><table>${body}</table>`,
    text: clean.map((row) => row.join('\t')).join('\n')
  }
}
