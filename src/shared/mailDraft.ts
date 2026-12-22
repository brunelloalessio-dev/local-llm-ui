/**
 * The «mail» block of an answer: a draft to correct, copy, or open in the mail program. ! Fioca never sends anything:
 * the program opens with the draft written, and sending is up to the person. Logic only.
 */
import { MAIL_BODY_MAX, MAIL_LINE_MAX } from './limits'
import { isObject, isText, oneLine } from './validate'

/** A draft: addresses in a row, the subject on one line, the text. */
export type MailDraft = { to: string; subject: string; body: string }

/** An address, alone or between the brackets of «Anna <anna@esempio.it>». ! None of the signs a link gives a meaning to. */
const ADDRESS = /[A-Za-z0-9._+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g

/**
 * The addresses in a text.
 *
 * @param text - as written
 * @returns them, without names
 */
export const addressesIn = (text: string): string[] =>
  text.split(/[,;\n]/).flatMap((piece) => {
    const found = piece.match(ADDRESS) ?? []
    // «a@b.it?bcc=c@d.it» is not an address with something after it: it is refused whole.
    return found.length === 1 && /^[^?&%]*$/.test(piece) ? found : []
  })

/**
 * Reads a «mail» block.
 *
 * @param source - the JSON the model wrote: `{"a": "…", "oggetto": "…", "testo": "…"}`
 * @returns the draft, or null when there is no text
 */
export function parseMail(source: string): MailDraft | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !isText(parsed.testo) || !parsed.testo.trim()) return null
  const to = Array.isArray(parsed.a) ? parsed.a.filter(isText).join(',') : isText(parsed.a) ? parsed.a : ''
  return {
    to: addressesIn(to).join(', ').slice(0, MAIL_LINE_MAX),
    subject: oneLine(parsed.oggetto, MAIL_LINE_MAX),
    body: parsed.testo.trim().slice(0, MAIL_BODY_MAX)
  }
}

/**
 * Reads what the page asks to open, not trusted.
 *
 * @param value - the draft as corrected on the card
 * @returns it, or null when something is wrong
 */
export function mailRequest(value: unknown): MailDraft | null {
  if (!isObject(value)) return null
  const { to, subject, body } = value
  if (!isText(to) || !isText(subject) || !isText(body)) return null
  if (to.length > MAIL_LINE_MAX || subject.length > MAIL_LINE_MAX || body.length > MAIL_BODY_MAX) return null
  return { to, subject, body }
}

/**
 * The link that opens a draft in the mail program.
 *
 * @param draft - the draft; addresses that are not such are left out
 * @returns a `mailto:` link with recipients, subject and text, and nothing else
 */
export function mailLink({ to, subject, body }: MailDraft): string {
  const lines = body.replace(/\r\n?|\n/g, '\r\n')
  const parts = [
    ...(subject.trim() ? [`subject=${encodeURIComponent(subject.replace(/\s+/g, ' ').trim())}`] : []),
    ...(lines ? [`body=${encodeURIComponent(lines)}`] : [])
  ]
  return `mailto:${addressesIn(to).join(',')}${parts.length ? `?${parts.join('&')}` : ''}`
}
