import { DOCUMENT_MAX } from '../documentParts'
import { docxWithParts } from './docxParts'
import { epubText } from './epub'
import { xlsxText } from './xlsx'
import { openZip } from './zip'

/** The files made of a zip of XML that can be read, by extension: Word, Excel and books. The old `.doc` and `.xls` are not zips of XML. */
export const OFFICE_EXTENSIONS = ['docx', 'xlsx', 'epub']

/**
 * Extracts the text of a Word or Excel file, or of a book. Used by the page, on the computer and on the phone.
 *
 * @param bytes The file.
 * @param extension `docx`, `xlsx` or `epub`.
 * @returns The text, empty if the document holds none.
 * @throws ProtectedBookError for a locked book. If the file is broken, protected by a password or of another kind.
 */
export async function officeText(bytes: Uint8Array, extension: string): Promise<string> {
  const read = openZip(bytes)
  if (extension === 'xlsx') return xlsxText(read, DOCUMENT_MAX)
  if (extension === 'epub') return epubText(read)
  return docxWithParts(read)
}
