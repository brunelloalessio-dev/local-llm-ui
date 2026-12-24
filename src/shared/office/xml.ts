/** A piece of an XML file: a tag opening or closing, or the text between tags. */
export type XmlPiece =
  | { kind: 'open'; name: string; attributes: Record<string, string> }
  | { kind: 'close'; name: string }
  | { kind: 'text'; text: string }

// ! Every repetition stops at the next `<`, and what is never closed is taken to the end:
// ! otherwise a file made on purpose would be scanned over and over and freeze the page.
const PIECE =
  /<!--[\s\S]*?(?:-->|$)|<\?[\s\S]*?(?:\?>|$)|<!\[CDATA\[([\s\S]*?)(?:\]\]>|$)|<(\/?)([^\s/<>!?]+)((?:\s+[^\s=/<>]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|([^<]+)/g
const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

/**
 * Replaces XML entities with their characters.
 *
 * @param text Text as written in the file.
 */
function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return NAMED[code] ?? whole
    const point = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
    return point <= 0x10ffff ? String.fromCodePoint(point) : whole
  })
}

/**
 * Reads an XML file piece by piece. Enough for Office files, which have no DTD of their own;
 * written here because `DOMParser` exists only in the page and not in the tests.
 * Tag names lose their prefix (`w:p` becomes `p`); attribute names keep it.
 * A self-closing tag gives both an opening and a closing piece.
 *
 * @param xml The file.
 * @returns The pieces in order.
 */
export function* xmlPieces(xml: string): Generator<XmlPiece> {
  for (const [, cdata, closing, tag, rawAttributes, selfClosing, text] of xml.matchAll(PIECE)) {
    if (cdata !== undefined) yield { kind: 'text', text: cdata }
    else if (text !== undefined) yield { kind: 'text', text: decode(text) }
    else if (tag !== undefined) {
      const name = tag.slice(tag.indexOf(':') + 1)
      if (closing) {
        yield { kind: 'close', name }
        continue
      }
      const attributes: Record<string, string> = {}
      for (const [, key, double, single] of rawAttributes.matchAll(ATTRIBUTE))
        attributes[key] = decode(double ?? single)
      yield { kind: 'open', name, attributes }
      if (selfClosing) yield { kind: 'close', name }
    }
  }
}

/**
 * The text of a file, in the encoding its first line declares.
 *
 * @param bytes the XML
 * @param declared what the server says of it, when the file says nothing
 * @returns the text
 */
export function decodeXml(bytes: Uint8Array, declared?: string): string {
  const head = new TextDecoder().decode(bytes.subarray(0, 200))
  const encoding = /encoding=["']([\w-]+)["']/i.exec(head)?.[1]
  try {
    return new TextDecoder(encoding || declared || 'utf-8').decode(bytes)
  } catch {
    return new TextDecoder().decode(bytes)
  }
}
