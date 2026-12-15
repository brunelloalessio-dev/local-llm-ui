/**
 * Which text is kept when a file is added to a project's documents.
 * A PDF that already has text keeps it and is not read again from the pictures.
 */
import { extname } from 'path'

/**
 * The text kept for one file. A PDF with no text is read from its page pictures when this
 * computer can (the Mac). The line that only says the file went on past the pages that were
 * read is not text: a long scan would otherwise never be recognised. Anywhere else, and for
 * any other empty file, nothing is kept and the window says so. A file that did not open stays an error.
 *
 * @param name the file name, to see that it is a PDF
 * @param extracted what the usual reader found, or `'error'` when the file did not open
 * @param readScan reads a scanned PDF; missing where that does not exist (Windows)
 * @param path the file, passed to `readScan`
 * @returns the text to store, `'error'`, or `''` when there is nothing to keep
 */
export async function textOfAddedFile(
  name: string,
  extracted: string | 'error',
  readScan: ((file: string) => Promise<string | null>) | null,
  path: string
): Promise<string | 'error'> {
  // ! A PDF that already has a page of text is never sent to recognition: the text layer wins.
  // The unread-pages line alone is not a page: `joinPdfPages` adds it when every page was empty.
  const pdf = extname(name).toLowerCase() === '.pdf'
  if (extracted === 'error' || !pdf || extracted.includes('[pagina ') || !readScan) return extracted
  try {
    const scanned = await readScan(path)
    return scanned?.trim() ? scanned : ''
  } catch {
    return ''
  }
}
