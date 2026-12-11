/**
 * The address `fioca://chiedi?testo=…`, which opens Fioca with a question written in the box.
 * Pure logic: no Electron. What arrives is untrusted (any page or app can open an address).
 */
import { ASK_TEXT_MAX } from './limits'
import { boundedText, trimmedText } from './validate'

/** Longest address looked at: a question of the longest size, every character written as `%xx`. */
const ADDRESS_MAX = ASK_TEXT_MAX * 3 + 200

/** The scheme Fioca answers to. */
export const ASK_SCHEME = 'fioca'

/**
 * Whether an address asks for the small window: `fioca://rapida`.
 *
 * @param address Anything.
 * @returns true for that address, with or without a question after it
 */
export function isQuickAddress(address: unknown): boolean {
  const text = boundedText(address, ADDRESS_MAX)
  if (!text) return false
  try {
    const url = new URL(text)
    return url.protocol === `${ASK_SCHEME}:` && ['rapida', 'quick'].includes(url.hostname.toLowerCase())
  } catch {
    return false
  }
}

/**
 * The question inside an address of Fioca.
 *
 * @param address Anything: a command-line argument or an address handed over by the system.
 * @returns The question, cut to the longest message; or null if it is another address or has no text.
 * @example askFromAddress('fioca://chiedi?testo=Ciao%20mondo') // 'Ciao mondo'
 */
export function askFromAddress(address: unknown): string | null {
  const source = boundedText(address, ADDRESS_MAX)
  if (!source) return null
  let url: URL
  try {
    url = new URL(source)
  } catch {
    return null
  }
  if (url.protocol !== `${ASK_SCHEME}:`) return null
  // «fioca://chiedi» puts «chiedi» in the host; «fioca:chiedi» or «fioca:///chiedi» in the path.
  const action = (url.hostname || url.pathname.replace(/^\/+/, '')).toLowerCase()
  if (action !== 'chiedi' && action !== 'ask') return null
  const text = trimmedText(url.searchParams.get('testo') ?? url.searchParams.get('text'), ASK_TEXT_MAX)
  return text || null
}
