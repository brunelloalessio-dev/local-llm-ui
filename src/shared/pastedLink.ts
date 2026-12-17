// Whether the message box holds nothing but one web address, so the link buttons can be offered. Logic only.
import { oneLine } from './validate'

/** Longest address worth offering the buttons for. */
const LINK_MAX = 2000

/**
 * The address in a message that is only an address.
 *
 * @param text What is in the message box.
 * @returns the address, or null when there is other text, more than one address or a scheme other than http(s)
 * @example pastedLink(' https://esempio.it/articolo ') // 'https://esempio.it/articolo'
 * @example pastedLink('guarda https://esempio.it') // null
 */
export function pastedLink(text: string): string | null {
  const trimmed = oneLine(text, LINK_MAX + 1)
  if (!trimmed || trimmed.length > LINK_MAX || /\s/.test(trimmed)) return null
  try {
    const url = new URL(trimmed)
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') ? trimmed : null
  } catch {
    return null
  }
}
