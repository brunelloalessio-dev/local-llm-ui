// Prints the letter of a card to PDF, for the window and for the other devices: words in, a file out, nothing is kept.
import { letterRequest } from '../shared/letter'
import { letterHtml } from '../shared/letterPrint'
import { isSignatureImage } from '../shared/pdfStamps'
import { printedPdf } from './exportPdf'
import { computerTexts } from './language'

/** Whether a letter is being printed: one at a time, so that a device cannot open many hidden pages. */
let printing = false

/**
 * The PDF of a letter.
 *
 * @param value - the letter as corrected on the card, not trusted
 * @param signature - the signature as a PNG, not trusted; missing or wrong, the letter is not signed
 * @returns the file in base64, or why there is none
 */
export async function letterPdf(
  value: unknown,
  signature?: unknown
): Promise<{ ok: boolean; pdf?: string; errore?: string }> {
  const failed = { ok: false, errore: computerTexts().letter.failed }
  const letter = letterRequest(value)
  if (!letter || printing) return failed
  printing = true
  try {
    const html = letterHtml(letter, computerTexts().letter.subject, isSignatureImage(signature) ? signature : undefined)
    // The margins are those of the page itself.
    const pdf = await printedPdf(html, { printBackground: true, pageSize: 'A4', preferCSSPageSize: true })
    return { ok: true, pdf: pdf.toString('base64') }
  } catch {
    return failed
  } finally {
    printing = false
  }
}
