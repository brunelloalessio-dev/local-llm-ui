/**
 * The QR code of an Italian pagoPA payment notice: which notice, who is paid and how much, exact to the cent. Fioca
 * only reads it: it never pays. Logic only.
 * The format is «PAGOPA|002|notice|tax code of the creditor|cents» (docs.pagopa.it, Avviso di pagamento, Codice QR).
 */
import { PHOTO_CODES_MAX, PHOTO_CODE_CHARS_MAX } from './limits'
import { boundedText, isObject } from './validate'

/** One notice to pay. The codes are text: their zeros at the start count. */
export type PagoPaNotice = {
  /** «Codice avviso», 18 digits. */
  code: string
  /** «Codice fiscale ente creditore», 11 digits. */
  creditor: string
  /** The sum of the code, whatever the card says afterwards. */
  cents: number
}

/** ! Nothing else passes: whoever printed the code could have written anything in it. */
const NOTICE = /^PAGOPA\|002\|(\d{18})\|(\d{11})\|(\d{1,11})$/

/**
 * Reads what a QR code holds.
 *
 * @param payload - the text of the code, not trusted
 * @returns the notice with its sum in cents, or null when it is another kind of code or has no sum
 * @example noticeIn('PAGOPA|002|302000000000000001|01234567890|8742') // { …, cents: 8742 }
 */
export function noticeIn(payload: string): PagoPaNotice | null {
  const found = NOTICE.exec(payload.trim())
  const cents = Number(found?.[3])
  return found && cents > 0 ? { code: found[1], creditor: found[2], cents } : null
}

/**
 * The notices on the photos of a paper, the same one once.
 *
 * @param payloads - what the codes hold
 * @returns each different notice; a sheet with instalments has one for each, and one for the whole sum
 */
export const noticesIn = (payloads: string[]): PagoPaNotice[] => [
  ...new Map(payloads.flatMap((one) => noticeIn(one) ?? []).map((one) => [JSON.stringify(one), one])).values()
]

/** A code in groups of four, to be copied by hand without losing the place. @param code its digits @returns them */
export const inFours = (code: string): string => code.replace(/(\d{4})(?=\d)/g, '$1 ')

/** Checks a saved notice. @param value what the file held @returns it, or undefined when something is wrong */
export const noticeFrom = (value: unknown): PagoPaNotice | undefined =>
  (isObject(value) &&
    noticeIn(`PAGOPA|002|${boundedText(value.code, 18)}|${boundedText(value.creditor, 11)}|${String(value.cents)}`)) ||
  undefined

/**
 * Reads what the helper printed about the codes of some photos.
 *
 * @param stdout - its output
 * @returns the text of every code, whatever photo it is on; none when the answer is not the expected one
 */
export function parseVisionCodes(stdout: string): string[] {
  let data: unknown
  try {
    data = JSON.parse(stdout)
  } catch {
    return []
  }
  if (!isObject(data) || !Array.isArray(data.pages)) return []
  return data.pages
    .flatMap((page) => (Array.isArray(page) ? page : []))
    .map((code) => boundedText(code, PHOTO_CODE_CHARS_MAX))
    .filter(Boolean)
    .slice(0, PHOTO_CODES_MAX)
}
