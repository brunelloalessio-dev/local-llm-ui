/**
 * Reads a saved e-mail (`.eml`, RFC 5322) and writes it out as a few lines of text:
 * sender, recipients, date, subject and the body. No package: only what real mail needs.
 */

/** A header block and the body that follows it. */
interface Part {
  headers: Map<string, string>
  body: string
}

/**
 * Splits a raw message at the first empty line and unfolds the header lines.
 *
 * @param raw The message, with any line ending.
 * @returns Lower-case header names with their values, and the body.
 */
function splitPart(raw: string): Part {
  const text = raw.replace(/\r\n?/g, '\n')
  // A part that starts with an empty line has no headers at all.
  if (text.startsWith('\n')) return { headers: new Map(), body: text.slice(1) }
  const cut = text.indexOf('\n\n')
  const head = cut < 0 ? text : text.slice(0, cut)
  const headers = new Map<string, string>()
  for (const line of head.replace(/\n[ \t]+/g, ' ').split('\n')) {
    const colon = line.indexOf(':')
    if (colon > 0) headers.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim())
  }
  return { headers, body: cut < 0 ? '' : text.slice(cut + 2) }
}

/** Decodes bytes in the named charset, falling back to UTF-8 for an unknown one. */
function decodeBytes(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset || 'utf-8').decode(bytes)
  } catch {
    return new TextDecoder('utf-8').decode(bytes)
  }
}

/**
 * Decodes the `=?charset?B|Q?…?=` words of a header.
 *
 * @param value A header value.
 * @returns The readable text.
 */
export function decodeHeader(value: string): string {
  return value
    .replace(/(\?=)\s+(=\?)/g, '$1$2')
    .replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_all, charset: string, kind: string, data: string) => {
      if (kind.toLowerCase() === 'b') return decodeBytes(base64Bytes(data), charset)
      return decodeBytes(quotedBytes(data.replace(/_/g, ' ')), charset)
    })
}

/** Turns base64 text into bytes; the page has no `Buffer`. */
function base64Bytes(text: string): Uint8Array {
  try {
    return Uint8Array.from(atob(text.replace(/\s/g, '')), (char) => char.charCodeAt(0))
  } catch {
    return new Uint8Array()
  }
}

/** Turns quoted-printable text (`=C3=A8`) into bytes. */
function quotedBytes(text: string): Uint8Array {
  const joined = text.replace(/=\n/g, '')
  const out: number[] = []
  for (let index = 0; index < joined.length; index += 1) {
    const hex = joined.slice(index + 1, index + 3)
    if (joined[index] === '=' && /^[0-9A-Fa-f]{2}$/.test(hex)) {
      out.push(parseInt(hex, 16))
      index += 2
    } else out.push(...new TextEncoder().encode(joined[index]))
  }
  return Uint8Array.from(out)
}

/** The value of one parameter of a structured header, such as `boundary` in a Content-Type. */
function parameter(header: string, name: string): string {
  const found = new RegExp(`${name}\\s*=\\s*("([^"]*)"|[^;\\s]+)`, 'i').exec(header)
  return found ? (found[2] ?? found[1]) : ''
}

/** Plain text out of an HTML body: breaks and block ends become lines, tags go. */
function htmlToText(html: string): string {
  return (
    html
      .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      // ! `&amp;` goes last, or `&amp;lt;` would turn into `<`.
      .replace(/&amp;/g, '&')
  )
}

/** The text of one part, after its transfer encoding and charset. */
function partText(part: Part): { text: string; html: boolean } {
  const type = part.headers.get('content-type') || 'text/plain'
  const encoding = (part.headers.get('content-transfer-encoding') || '').toLowerCase()
  const charset = parameter(type, 'charset')
  let bytes: Uint8Array
  if (encoding === 'base64') bytes = base64Bytes(part.body)
  else if (encoding === 'quoted-printable') bytes = quotedBytes(part.body)
  else bytes = new TextEncoder().encode(part.body)
  const html = /text\/html/i.test(type)
  const text = decodeBytes(bytes, charset)
  return { text: html ? htmlToText(text) : text, html }
}

/** The best readable body of a message: plain text first, HTML if that is all there is. */
function bodyText(part: Part): string {
  const type = part.headers.get('content-type') || ''
  const boundary = /multipart\//i.test(type) ? parameter(type, 'boundary') : ''
  if (!boundary) return /^text\/|^$/i.test(type.trim()) ? partText(part).text : ''
  const pieces = part.body
    .split('--' + boundary)
    .slice(1)
    .filter((piece) => !piece.startsWith('--'))
    .map((piece) => splitPart(piece.replace(/^\r?\n/, '')))
  const texts = pieces
    .filter((piece) => !/^attachment/i.test(piece.headers.get('content-disposition') || ''))
    .map((piece) => ({ piece, text: bodyText(piece) }))
    .filter((one) => one.text.trim())
  const plain = texts.find((one) => !/text\/html/i.test(one.piece.headers.get('content-type') || ''))
  return (plain ?? texts[0])?.text ?? ''
}

/**
 * Writes a saved e-mail as text.
 *
 * @param raw The `.eml` file as text.
 * @param labels The names of the lines (From, To, Date, Subject), in the user's language.
 * @returns The lines and the body, or null when the file has no sender, subject or date.
 * @example emailText('From: a@b.it\nSubject: Hi\n\nHello', labels) // "From: a@b.it\nSubject: Hi\n\nHello"
 */
export function emailText(
  raw: string,
  labels: Record<'from' | 'to' | 'cc' | 'date' | 'subject', string>
): string | null {
  const message = splitPart(raw)
  const get = (name: string): string => decodeHeader(message.headers.get(name) || '')
  if (!get('from') && !get('subject') && !get('date')) return null
  const lines = (['from', 'to', 'cc', 'date', 'subject'] as const)
    .filter((name) => get(name))
    .map((name) => `${labels[name]}: ${get(name)}`)
  return `${lines.join('\n')}\n\n${bodyText(message).trim()}`
}
