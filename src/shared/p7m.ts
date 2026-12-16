/**
 * Takes the signed file out of a `.p7m` (a CMS «signed data»), as signed Italian e-invoices come.
 * The signature is not checked: this only reads what is inside.
 */
import { P7M_DEPTH_MAX } from './limits'

/** The bytes of the OID «data» (1.2.840.113549.1.7.1), which comes right before the content. */
const DATA_OID = [0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x01]

/** One element: its tag, where its content starts and ends, and where the next one begins. */
type Element = { tag: number; from: number; to: number; next: number }

/**
 * Reads the element at a place, definite or indefinite length.
 *
 * @param bytes the file
 * @param at where the element starts
 * @param depth how deep the reading is, to stop on a file made on purpose
 * @returns the element, or null when the bytes are not one
 */
function elementAt(bytes: Uint8Array, at: number, depth: number): Element | null {
  if (depth > P7M_DEPTH_MAX || at + 2 > bytes.length) return null
  const tag = bytes[at]
  const first = bytes[at + 1]
  let from = at + 2
  if (first === 0x80) {
    // Indefinite length: the children go on until two zero bytes.
    let inner = from
    while (inner + 1 < bytes.length && !(bytes[inner] === 0 && bytes[inner + 1] === 0)) {
      const child = elementAt(bytes, inner, depth + 1)
      if (!child) return null
      inner = child.next
    }
    return { tag, from, to: inner, next: inner + 2 }
  }
  let length = first
  if (first > 0x80) {
    const count = first & 0x7f
    if (count > 4) return null
    length = 0
    for (let index = 0; index < count; index++) length = length * 256 + bytes[from + index]
    from += count
  }
  const to = from + length
  return to <= bytes.length ? { tag, from, to, next: to } : null
}

/**
 * The bytes of an octet string, which may be cut in pieces nested one in another.
 *
 * @param bytes the file
 * @param element the octet string
 * @param parts where the pieces go
 * @param depth how deep the reading is
 * @returns false when a piece is not readable
 */
function collect(bytes: Uint8Array, element: Element, parts: Uint8Array[], depth: number): boolean {
  if (element.tag === 0x04) {
    parts.push(bytes.subarray(element.from, element.to))
    return true
  }
  if (element.tag !== 0x24) return false
  for (let at = element.from; at < element.to;) {
    const child = elementAt(bytes, at, depth + 1)
    if (!child || !collect(bytes, child, parts, depth + 1)) return false
    at = child.next
  }
  return true
}

/**
 * The file signed inside a `.p7m`, as DER or as base64 text.
 *
 * @param file the `.p7m`
 * @returns the content, or null when this is not a signed file that holds it
 */
export function p7mContent(file: Uint8Array): Uint8Array | null {
  let bytes = file
  if (bytes[0] !== 0x30) {
    try {
      const text = new TextDecoder().decode(bytes).replace(/-----[^-]+-----|\s/g, '')
      bytes = Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
    } catch {
      return null
    }
  }
  const at = bytes.findIndex(
    (byte, index) => byte === 0x06 && DATA_OID.every((value, offset) => bytes[index + offset] === value)
  )
  if (at < 0) return null
  // After the OID comes [0], and inside it the octet string.
  const wrapper = elementAt(bytes, at + DATA_OID.length, 0)
  const inner = wrapper?.tag === 0xa0 ? elementAt(bytes, wrapper.from, 1) : null
  const parts: Uint8Array[] = []
  if (!inner || !collect(bytes, inner, parts, 1)) return null
  const content = new Uint8Array(parts.reduce((total, part) => total + part.length, 0))
  let offset = 0
  for (const part of parts) {
    content.set(part, offset)
    offset += part.length
  }
  return content
}
