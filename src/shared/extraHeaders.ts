/** Headers the request library sets by itself: an extra line must not change them. */
const FORBIDDEN = new Set(['host', 'content-length', 'transfer-encoding', 'connection', 'content-type'])

/** Most extra headers that are sent. */
const MAX_HEADERS = 10

/**
 * Turns the text of the extra-headers field into headers.
 * One header per line, as `Name: value`. Lines that are blank, have no colon, a name that is
 * not valid, a value with control characters or a name the library sets itself are left out.
 *
 * @param text - what is written in the field
 * @returns the headers, in order, at most ten
 * @example parseExtraHeaders('X-Api-Key: abc\nbad line') // { 'X-Api-Key': 'abc' }
 */
export function parseExtraHeaders(text: string): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const line of String(text || '').split(/\r?\n/)) {
    if (Object.keys(headers).length >= MAX_HEADERS) break
    const colon = line.indexOf(':')
    if (colon < 1) continue
    const name = line.slice(0, colon).trim()
    const value = line.slice(colon + 1).trim()
    if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(name)) continue
    if (FORBIDDEN.has(name.toLowerCase())) continue
    // eslint-disable-next-line no-control-regex
    if (!value || /[\u0000-\u001f\u007f]/.test(value)) continue
    headers[name] = value
  }
  return headers
}
