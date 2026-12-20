/**
 * Hides the personal data of a question before it goes to a model that does not stay on the computer:
 * IBANs, Italian tax codes, e-mail addresses and telephone numbers become placeholders such as `[IBAN_1]`,
 * and the answer gets the real values back. The same value always has the same placeholder, so the model
 * can still say «the first IBAN». Logic only, with no Electron and no DOM.
 */
import { REDACT_PLACEHOLDER_MAX } from './limits'

/** What is hidden, with the word the placeholder carries. Order matters: the longest shapes go first. */
const KINDS: { name: string; pattern: RegExp }[] = [
  { name: 'EMAIL', pattern: /[\w.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g },
  { name: 'IBAN', pattern: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,3})?\b/g },
  { name: 'CF', pattern: /\b[A-Za-z]{6}\d{2}[A-Za-z]\d{2}[A-Za-z]\d{3}[A-Za-z]\b/g },
  // A telephone number: with a country code, a mobile one (3xx) or a landline starting with 0.
  {
    name: 'TEL',
    pattern:
      /(?<!\d)(?<!\d[.,])(?:(?:\+|00)\d{1,3}[ .-]?)?(?:3\d{2}[ -]?\d{3}[ -]?\d{3,4}|0\d{1,3}[ .-]?\d{5,8})(?!\d)(?![.,]\d)/g
  }
]

/** A placeholder written by `redact`. */
const PLACEHOLDER = /\[(?:EMAIL|IBAN|CF|TEL)_\d+\]/g

/** A hider for one request: it keeps the values it has hidden, to give them back. */
export type Redactor = {
  /** The text with the personal data replaced by placeholders. */
  redact: (text: string) => string
  /** The text with the placeholders replaced by the real values; unknown ones stay as they are. */
  restore: (text: string) => string
  /** Every string inside a value (a tool call argument) with the personal data hidden. */
  redactDeep: <T>(value: T) => T
  /** Every string inside a value (a tool call argument), restored. */
  restoreDeep: <T>(value: T) => T
  /** How many different values were hidden. */
  count: () => number
  /** Restores a stream: pass pieces in, get the text that can be shown now; `flush` gives the rest. */
  streamer: () => { push: (piece: string) => string; flush: () => string }
}

/**
 * Makes a hider.
 *
 * @returns a `Redactor` with its own memory of what it hid
 * @example const r = createRedactor(); r.redact('Scrivi a anna@x.it') // 'Scrivi a [EMAIL_1]'
 */
export function createRedactor(): Redactor {
  const byValue = new Map<string, string>()
  const byPlaceholder = new Map<string, string>()
  const counters = new Map<string, number>()

  const hide = (name: string, value: string): string => {
    // An e-mail keeps its dots and dashes: «a.b@x.it» and «ab@x.it» are two people.
    const key =
      name === 'EMAIL' ? `${name}:${value.toLowerCase()}` : `${name}:${value.replace(/[ .-]/g, '').toUpperCase()}`
    const known = byValue.get(key)
    if (known) return known
    const number = (counters.get(name) ?? 0) + 1
    counters.set(name, number)
    const placeholder = `[${name}_${number}]`
    byValue.set(key, placeholder)
    byPlaceholder.set(placeholder, value)
    return placeholder
  }

  const redact = (text: string): string =>
    KINDS.reduce((current, kind) => current.replace(kind.pattern, (value) => hide(kind.name, value)), text)

  const restore = (text: string): string =>
    byPlaceholder.size ? text.replace(PLACEHOLDER, (found) => byPlaceholder.get(found) ?? found) : text

  // The values are letters, digits and «.+-@» only, so they cannot break the JSON text they are put back into.
  const restoreDeep = <T>(value: T): T =>
    byPlaceholder.size ? (JSON.parse(restore(JSON.stringify(value))) as T) : value

  const streamer = () => {
    let held = ''
    return {
      push(piece: string): string {
        const text = held + piece
        // A «[» with no «]» yet may be the start of a placeholder: hold it until the next piece.
        const open = text.lastIndexOf('[')
        const cut =
          open >= 0 && !text.includes(']', open) && text.length - open <= REDACT_PLACEHOLDER_MAX ? open : text.length
        held = text.slice(cut)
        return restore(text.slice(0, cut))
      },
      flush(): string {
        const rest = held
        held = ''
        return restore(rest)
      }
    }
  }

  const redactDeep = <T>(value: T): T => JSON.parse(redact(JSON.stringify(value))) as T

  return { redact, restore, redactDeep, restoreDeep, count: () => byPlaceholder.size, streamer }
}
