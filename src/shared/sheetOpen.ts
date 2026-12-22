/**
 * The sheets of an Excel or CSV attached to a message, ready for «Open as sheet». They come from the text Fioca read
 * when the file was attached, so they open on the phone too and after the file is gone: values, not formulas.
 */
import { isSheetFile, sheetsOf } from './sheetSum'

/** A sheet to open: its name and its cells, row 1 being the heading. */
export type AttachedSheet = { name: string; rows: string[][] }

/** A number as an Excel file stores it: a dot for the decimals, never a zero at the end («1.500» was typed as text). */
const STORED_DECIMAL = /^(-?(?:0|[1-9]\d*))\.(\d*[1-9])(%?)$/

/**
 * The visible sheets of an attachment that have something in them.
 *
 * @param doc - the attachment, with its name and the text read from it
 * @returns its sheets; none when it is not a spreadsheet
 */
export function attachedSheets(doc: { nome: string; testo: string }): AttachedSheet[] {
  if (!isSheetFile(doc.nome, doc.testo) || !doc.testo.trim()) return []
  return sheetsOf({ name: doc.nome, text: doc.testo, cut: false })
    .filter((sheet) => sheet.rows.length > 0)
    .map((sheet) => ({
      name: sheet.name || doc.nome.replace(/\.[^.]+$/, ''),
      // ! «1.125» stored by Excel is one and a bit; the sheet would read it as an Italian thousand.
      rows: sheet.italian
        ? sheet.rows
        : sheet.rows.map((row) => row.map((cell) => cell.replace(STORED_DECIMAL, '$1,$2$3')))
    }))
}
