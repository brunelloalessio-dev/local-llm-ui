/**
 * Text of a scanned PDF for a project's documents, read with Apple's Vision on the Mac.
 * The window already does this by drawing the pages and calling `vision:text`. A project document
 * is read in this process, which has no page to draw on, so the same helper renders the pages
 * (PDFKit) and runs the same recognition. Nothing is downloaded and nothing leaves the computer.
 * On Windows the helper is missing and this returns null: the file is refused, as before.
 */
import { execFile } from 'child_process'
import { stat } from 'fs/promises'
import { FILE_MAX, OCR_PAGES_MAX } from '../shared/limits'
import { parseScannedPdf, scannedPdfDocument } from '../shared/visionText'
import { nativeHelperPath } from './nativeHelper'

/** A page takes about a second, and the helper reads up to `OCR_PAGES_MAX` of them. */
const PDF_TIMEOUT_MS = 180_000

/**
 * The text of a scanned PDF, one paragraph per page.
 *
 * @param path the PDF the person picked
 * @returns the text, an empty string when the pages hold no readable text, or null when this
 * computer cannot read it (Windows, helper missing, file too big or unreadable)
 */
export async function readScannedPdf(path: string): Promise<string | null> {
  const helper = nativeHelperPath('vision-helper')
  if (!helper) return null
  try {
    const info = await stat(path)
    if (!info.isFile() || info.size > FILE_MAX) return null
  } catch {
    return null
  }
  const stdout = await new Promise<string>((resolve) =>
    execFile(
      helper,
      ['pdf', path, String(OCR_PAGES_MAX)],
      { timeout: PDF_TIMEOUT_MS, maxBuffer: 8_000_000 },
      (error, out) => resolve(error ? '' : out)
    )
  )
  const parsed = parseScannedPdf(stdout)
  if (!parsed) return null
  return scannedPdfDocument(parsed.pages, parsed.total)
}
