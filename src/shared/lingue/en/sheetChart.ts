// The chart Fioca draws from a spreadsheet, and the rows behind each value.
import type { Testi } from '../it'

export const sheetChart: Testi['sheetChart'] = {
  locale: 'en-GB',
  title: (column, by) => `${column} by ${by}`,
  from: (column, file, sheet, rows) =>
    `From column “${column}” of “${file}”${sheet ? `, sheet “${sheet}”` : ''}, ${rows === 1 ? 'one row' : `${rows} rows`}.`,
  skipped: (count) => `Left out for having no number: ${count}.`,
  left: (count) => `Values not drawn: ${count}.`,
  cut: 'The file was cut short: this covers only the part read.',
  rows: (name, count, total) => `${name} · ${count === 1 ? 'one row' : `${count} rows`} · ${total}`,
  more: (count) => `Rows not shown: ${count}.`,
  notKept: 'The rows of a project’s document are not kept in the chat.',
  close: 'Close the rows'
}
