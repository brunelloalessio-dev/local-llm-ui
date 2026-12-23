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
export function noticeIn(payload: string): (PagoPaNotice & { cents: number }) | null {
  const found = NOTICE.exec(payload.trim())
  const cents = Number(found?.[3])
  return found && cents > 0 ? { code: found[1], creditor: found[2], cents } : null
}

/**
 * The notice a paper is about. A sheet with instalments has a code for each one and one for the whole sum: then the
 * code counts only when its sum is the one read on the paper.
 *
 * @param payloads - what the codes of the photos hold
 * @param cents - the sum read on the paper, or null
 * @returns the notice with its exact sum, or null when there is none or it is not clear which one
 */
export function noticeOf(payloads: string[], cents: number | null): (PagoPaNotice & { cents: number }) | null {
  const notices = new Map(payloads.flatMap((payload) => noticeIn(payload) ?? []).map((one) => [one.code, one]))
  if (notices.size === 1) return [...notices.values()][0]
  const same = [...notices.values()].filter((one) => one.cents === cents)
  return same.length === 1 ? same[0] : null
}

/** A code in groups of four, to be copied by hand without losing the place. @param code its digits @returns them */
export const inFours = (code: string): string => code.replace(/(\d{4})(?=\d)/g, '$1 ')

/** Checks a saved notice. @param value what the file held @returns it, or undefined when something is wrong */
export function noticeFrom(value: unknown): PagoPaNotice | undefined {
  if (!isObject(value)) return undefined
  const [code, creditor] = [boundedText(value.code, 18), boundedText(value.creditor, 11)]
  return /^\d{18}$/.test(code) && /^\d{11}$/.test(creditor) ? { code, creditor } : undefined
}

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
