import { boundedText, isObject } from './validate'

/**
 * Reads a base64url text, as the phone does with the link.
 *
 * @param payload the text after `accesso=`
 * @returns the decoded text, or null when it is not base64url
 */
function decodeBase64Url(payload: string): string | null {
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
    const binary = atob(b64 + pad)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

/**
 * The access code inside a link's `accesso=` value.
 * A shortcut pastes that value as the bearer: it is the same code, still wrapped.
 *
 * @param payload the text after `accesso=`
 * @returns the code, or null when the value is not one of those links
 */
export function tokenFromAccess(payload: string): string | null {
  const json = decodeBase64Url(payload)
  if (!json) return null
  try {
    const parsed: unknown = JSON.parse(json)
    if (!isObject(parsed)) return null
    const token = boundedText(parsed.token, 200)
    return token.length >= 16 ? token : null
  } catch {
    return null
  }
}
