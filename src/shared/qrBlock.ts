/**
 * The «qr» block of an answer: the model writes only what the code holds, a text or a Wi-Fi network, and Fioca
 * writes the code. The Wi-Fi string is built here, so its special characters are always escaped as phones expect.
 */
import { QR_TEXT_MAX } from './limits'
import { boundedText, isObject, oneLine } from './validate'

/** A code to draw: what it holds, what is written under it, and whether it is a network. */
export type QrBlock = { content: string; title: string; wifi?: true }

/**
 * Escapes a value of the Wi-Fi string: backslash, semicolon, comma, colon and double quote.
 *
 * @param value - a name or a password
 * @returns the value as phones read it
 */
const escaped = (value: string) => value.replace(/([\\;,:"])/g, '\\$1')

/**
 * Reads a «qr» block.
 *
 * @param source - the JSON the model wrote: `{"testo": "…"}` or `{"wifi": {"nome": "…", "password": "…"}}`
 * @returns the code to draw, or null when there is nothing that can be one
 * @example parseQrBlock('{"wifi": {"nome": "Casa", "password": "x"}}') // { content: 'WIFI:T:WPA;S:Casa;P:x;;', … }
 */
export function parseQrBlock(source: string): QrBlock | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed)) return null
  if (isObject(parsed.wifi)) {
    const name = oneLine(parsed.wifi.nome, 64)
    const password = boundedText(parsed.wifi.password, 64)
    if (!name) return null
    const content = password
      ? `WIFI:T:WPA;S:${escaped(name)};P:${escaped(password)};;`
      : `WIFI:T:nopass;S:${escaped(name)};;`
    return { content, title: name, wifi: true }
  }
  const text = boundedText(parsed.testo, QR_TEXT_MAX).trim()
  return text ? { content: text, title: oneLine(text, 80) } : null
}
