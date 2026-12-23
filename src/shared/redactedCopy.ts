/**
 * A document with its personal data covered, to hand to somebody else: what was covered is listed, so it can be
 * checked. ! Only the shapes `redact` knows: names and addresses stay. Logic only.
 */
import { createRedactor } from './redact'

/** What a covered value is. */
export type CoveredKind = 'IBAN' | 'CF' | 'EMAIL' | 'TEL'

/** One value that was covered, with what stands in its place. */
export type Covered = { kind: CoveredKind; placeholder: string; value: string }

/** The marks of page and chapter the readers add: they are not of the document. */
const MARKS = /^\[(?:pagina|capitolo) \d+\][ \t]*\n?/gm

/**
 * Covers IBANs, tax codes, e-mail addresses and telephone numbers.
 *
 * @param text - the text of a document
 * @returns the text to save, and each different value that was covered, in order
 * @example redactedCopy('Scrivi a anna@x.it').text // 'Scrivi a [EMAIL_1]'
 */
export function redactedCopy(text: string): { text: string; covered: Covered[] } {
  const redactor = createRedactor()
  const hidden = redactor.redact(text.replace(MARKS, ''))
  const placeholders = [...new Set(hidden.match(/\[(?:EMAIL|IBAN|CF|TEL)_\d+\]/g) ?? [])]
  return {
    text: hidden,
    covered: placeholders.map((placeholder) => ({
      kind: placeholder.slice(1, placeholder.indexOf('_')) as CoveredKind,
      placeholder,
      value: redactor.restore(placeholder)
    }))
  }
}
