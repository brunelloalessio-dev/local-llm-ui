import { DOCUMENT_MAX } from '../documentParts'
import { docxText } from './docx'
import { xlsxText } from './xlsx'
import { openZip } from './zip'

/** The Office files that can be read, by extension. The old `.doc` and `.xls` are not zips of XML. */
export const OFFICE_EXTENSIONS = ['docx', 'xlsx']

/**
 * Extracts the text of a Word or Excel file. Used by the page, on the computer and on the phone.
 *
 * @param bytes The file.
 * @param extension `docx` or `xlsx`.
 * @returns The text, empty if the document holds none.
 * @throws If the file is broken, protected by a password or of another kind.
 */
export async function officeText(bytes: Uint8Array, extension: string): Promise<string> {
  const read = openZip(bytes)
  if (extension === 'xlsx') return xlsxText(read, DOCUMENT_MAX)
  const body = await read('word/document.xml')
  if (!body) throw new Error('Not a Word document')
  return docxText(body)
}
