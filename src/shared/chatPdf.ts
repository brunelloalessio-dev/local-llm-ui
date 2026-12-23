import { cutText } from './validate'

// Paper, not the dark window: the file is meant to be read and printed.
const PRINT_CSS = `
body { font: 12pt/1.5 -apple-system, "Segoe UI", sans-serif; color: #1c1917; margin: 0; }
h1 { font-size: 20pt; line-height: 1.2; margin: 0 0 0.8em; }
h2, h3, h4, h5, h6 { font-size: 14pt; line-height: 1.3; margin: 1.1em 0 0.3em; }
p { margin: 0.45em 0; }
ul, ol { margin: 0.4em 0; padding-left: 1.3em; }
li { margin: 0.15em 0; }
pre { background: #f5f5f4; padding: 8px 10px; white-space: pre-wrap; word-wrap: break-word; font-size: 10pt; }
code { font-family: ui-monospace, "Cascadia Mono", "SF Mono", Consolas, monospace; font-size: 0.92em; }
blockquote { margin: 0.6em 0; padding-left: 0.8em; border-left: 3px solid #d6d3d1; color: #44403c; }
table { border-collapse: collapse; width: 100%; margin: 0.6em 0; }
th, td { border: 1px solid #d6d3d1; padding: 4px 8px; text-align: left; vertical-align: top; }
th { background: #f5f5f4; }
a { color: inherit; }
hr { border: 0; border-top: 1px solid #d6d3d1; margin: 1em 0; }
`

type Block = { html: string; next: number }

/**
 * The Markdown that goes into the PDF. Past `max` it stops on a line and adds `note`.
 * An open code fence is closed first, so the note is not swallowed by the code.
 *
 * @param content whatever the window sent
 * @param max characters kept from the chat
 * @param note sentence added when the chat was cut
 * @returns the Markdown to print, or '' when `content` is not text
 */
export function chatPdfSource(content: unknown, max: number, note: string): string {
  const text = cutText(content, max + 1)
  if (text.length <= max) return text
  const slice = text.slice(0, max)
  const at = slice.lastIndexOf('\n')
  const kept = at > 0 ? slice.slice(0, at) : slice
  const openFence = (kept.match(/^```/gm)?.length ?? 0) % 2 === 1
  return `${openFence ? `${kept}\n\`\`\`` : kept}\n\n${note}`
}

/**
 * A printable page for one chat. Text from the chat is escaped: nothing in it runs as a page.
 *
 * @param markdown the chat, as written by `chatText`
 * @returns a whole HTML document
 */
export function chatPdfHtml(markdown: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PRINT_CSS}</style></head><body>${markdownBody(markdown)}</body></html>`
}

/** Width of the picture of an answer, in the units of the page: a phone shows it whole, with the text still easy to read. */
export const IMAGE_WIDTH = 640
/** Tallest picture, in real pixels: beyond this Chromium draws nothing. */
const IMAGE_PIXELS_MAX = 16_000

/** Warm light paper, with some air around: it is looked at on a phone, not printed. */
const IMAGE_CSS = `
html { background: #faf6ec; }
body { padding: 36px 36px 28px; font-size: 17px; overflow-wrap: anywhere; }
pre, th { background: #f1ebdc; }
.mark { margin: 28px 0 0; text-align: right; font-size: 13px; color: #78716c; }
`

/**
 * How many real pixels for each one of the page: two, or fewer when the answer is very long.
 *
 * @param height of the page
 * @returns the scale
 * @example imageScale(1000) // 2
 */
export const imageScale = (height: number): number => Math.min(2, IMAGE_PIXELS_MAX / height)

/**
 * The page drawn as the picture of an answer (light paper, chosen on 23/12/2026).
 *
 * @param markdown the answer
 * @returns a whole HTML document
 */
export function answerImageHtml(markdown: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PRINT_CSS}${IMAGE_CSS}</style></head><body>${markdownBody(markdown)}<p class="mark">Fioca</p></body></html>`
}

/**
 * Turns characters that would start a tag into text.
 *
 * @param text a piece of the chat
 * @returns the same piece, safe to place in HTML
 */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * A web address the PDF may keep as a link. Anything else stays text, so it cannot point at a script.
 *
 * @param url the address written in the chat
 * @returns it, or null when it is not http or https
 */
function safeHref(url: string): string | null {
  if (!/^https?:\/\//i.test(url)) return null
  if (/[\u0000-\u001f\s"'<>\\]/.test(url)) return null
  return url
}

/**
 * One inline mark at `index` (bold, code, italic, a link, a picture's name), or null.
 *
 * @param source the line
 * @param index where to look
 * @returns the HTML and how many characters it used
 */
function readMark(source: string, index: number): { html: string; length: number } | null {
  if (source.startsWith('![', index)) {
    // The picture stays a name: the hidden page must not fetch it.
    const image = /^!\[([^\]\n]*)\]\([^)\n]*\)/.exec(source.slice(index))
    if (!image) return null
    return { html: escapeHtml(image[1]), length: image[0].length }
  }
  if (source.startsWith('**', index)) {
    const end = source.indexOf('**', index + 2)
    const inner = end === -1 ? '' : source.slice(index + 2, end)
    if (!inner.trim() || inner.includes('\n')) return null
    return { html: `<strong>${inlineHtml(inner)}</strong>`, length: end + 2 - index }
  }
  if (source[index] === '`') {
    const end = source.indexOf('`', index + 1)
    const inner = end === -1 ? null : source.slice(index + 1, end)
    if (inner === null || inner.includes('\n')) return null
    return { html: `<code>${escapeHtml(inner)}</code>`, length: end + 1 - index }
  }
  if (source[index] === '*') {
    const end = source.indexOf('*', index + 1)
    const inner = end === -1 ? '' : source.slice(index + 1, end)
    if (!inner.trim() || inner.includes('\n') || inner.includes('*')) return null
    return { html: `<em>${inlineHtml(inner)}</em>`, length: end + 1 - index }
  }
  if (source[index] === '[') {
    const link = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(source.slice(index))
    const href = link ? safeHref(link[2]) : null
    if (!link || !href) return null
    return { html: `<a href="${escapeHtml(href)}">${inlineHtml(link[1])}</a>`, length: link[0].length }
  }
  return null
}

/**
 * A line of the chat, with its marks, and the rest as text.
 *
 * @param source the line
 * @returns HTML
 */
function inlineHtml(source: string): string {
  let out = ''
  let index = 0
  while (index < source.length) {
    const mark = readMark(source, index)
    if (mark && mark.length > 0) {
      out += mark.html
      index += mark.length
      continue
    }
    const start = index
    index += 1
    while (index < source.length && !'`*['.includes(source[index]) && !source.startsWith('![', index)) index += 1
    out += escapeHtml(source.slice(start, index))
  }
  return out
}

/**
 * A list item, or null when the line is ordinary text. `---` is a rule, not a bullet.
 *
 * @param line one line
 * @returns whether it is numbered, and the text after the marker
 */
function listItem(line: string): { ordered: boolean; text: string } | null {
  const match = /^\s*(?:[-*]|\d+[.)])\s+(\S.*)$/.exec(line)
  if (!match) return null
  return { ordered: /^\s*\d/.test(line), text: match[1] }
}

/**
 * The cells of a table row, or null when the line is not one.
 *
 * @param line one line
 * @returns the cells, trimmed
 */
function cellsOf(line: string): string[] | null {
  const trimmed = line.trim()
  if (!trimmed.includes('|')) return null
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
  return cells.length >= 2 ? cells : null
}

/**
 * True when the line is the `| --- | --- |` under a header.
 *
 * @param line one line
 * @returns whether every cell is a rule of at least three dashes
 */
function isDivider(line: string): boolean {
  const cells = cellsOf(line)
  return Boolean(cells?.every((cell) => /^:?-{3,}:?$/.test(cell)))
}

/**
 * True when this line and the next are a table header.
 *
 * @param lines the chat, split
 * @param index the line to test
 * @returns whether a table starts here
 */
function isTable(lines: string[], index: number): boolean {
  return Boolean(cellsOf(lines[index]) && lines[index + 1] !== undefined && isDivider(lines[index + 1]))
}

/**
 * True when a new block starts at this line, so a paragraph must stop.
 *
 * @param lines the chat, split
 * @param index the line to test
 * @returns whether `takeBlock` would claim it
 */
function startsBlock(lines: string[], index: number): boolean {
  const line = lines[index]
  if (!line) return false
  if (line.startsWith('```')) return true
  if (/^#{1,6}\s+\S/.test(line)) return true
  if (/^(?:---|\*\*\*|___)\s*$/.test(line)) return true
  if (line.startsWith('>')) return true
  if (listItem(line)) return true
  return isTable(lines, index)
}

/**
 * A fenced block. The closing fence can be missing: the rest of the chat stays code, and escaped.
 *
 * @param lines the chat, split
 * @param start the opening fence
 * @returns the HTML and the line after the block
 */
function takeFence(lines: string[], start: number): Block {
  const body: string[] = []
  let index = start + 1
  while (index < lines.length && !lines[index].startsWith('```')) {
    body.push(lines[index])
    index += 1
  }
  const next = index < lines.length ? index + 1 : index
  return { html: `<pre><code>${escapeHtml(body.join('\n'))}</code></pre>`, next }
}

/**
 * Consecutive quoted lines.
 *
 * @param lines the chat, split
 * @param start the first `>`
 * @returns the HTML and the line after the quote
 */
function takeQuote(lines: string[], start: number): Block {
  const parts: string[] = []
  let index = start
  while (index < lines.length && lines[index].startsWith('>')) {
    parts.push(inlineHtml(lines[index].replace(/^>\s?/, '')))
    index += 1
  }
  return { html: `<blockquote><p>${parts.join('<br>')}</p></blockquote>`, next: index }
}

/**
 * Consecutive items of the same kind.
 *
 * @param lines the chat, split
 * @param start the first item
 * @returns the HTML and the line after the list
 */
function takeList(lines: string[], start: number): Block {
  const first = listItem(lines[start])
  if (!first) return takeParagraph(lines, start)
  const items: string[] = []
  let index = start
  while (index < lines.length) {
    const item = listItem(lines[index])
    if (!item || item.ordered !== first.ordered) break
    items.push(`<li>${inlineHtml(item.text)}</li>`)
    index += 1
  }
  const tag = first.ordered ? 'ol' : 'ul'
  return { html: `<${tag}>${items.join('')}</${tag}>`, next: index }
}

/**
 * A table: the header, the dashes, then the rows.
 *
 * @param lines the chat, split
 * @param start the header
 * @returns the HTML and the line after the table
 */
function takeTable(lines: string[], start: number): Block {
  const header = cellsOf(lines[start]) ?? []
  const rows: string[][] = []
  let index = start + 2
  while (index < lines.length) {
    const cells = cellsOf(lines[index])
    if (!cells || isDivider(lines[index])) break
    rows.push(cells)
    index += 1
  }
  const head = header.map((cell) => `<th>${inlineHtml(cell)}</th>`).join('')
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${inlineHtml(cell)}</td>`).join('')}</tr>`).join('')
  return { html: `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`, next: index }
}

/**
 * Ordinary lines, until a blank line or a block.
 *
 * @param lines the chat, split
 * @param start the first line
 * @returns the HTML and the line after the paragraph
 */
function takeParagraph(lines: string[], start: number): Block {
  const collected = [lines[start]]
  let index = start + 1
  while (index < lines.length && lines[index].trim() && !startsBlock(lines, index)) {
    collected.push(lines[index])
    index += 1
  }
  return { html: `<p>${collected.map((line) => inlineHtml(line.trim())).join(' ')}</p>`, next: index }
}

/**
 * The block that starts at this line.
 *
 * @param lines the chat, split
 * @param start where to read
 * @returns the HTML and the line after the block
 */
function takeBlock(lines: string[], start: number): Block {
  const line = lines[start]
  if (line.startsWith('```')) return takeFence(lines, start)
  const heading = /^(#{1,6})\s+(\S.*)$/.exec(line)
  if (heading) {
    const level = heading[1].length
    return { html: `<h${level}>${inlineHtml(heading[2].trim())}</h${level}>`, next: start + 1 }
  }
  if (/^(?:---|\*\*\*|___)\s*$/.test(line)) return { html: '<hr>', next: start + 1 }
  if (line.startsWith('>')) return takeQuote(lines, start)
  if (listItem(line)) return takeList(lines, start)
  if (isTable(lines, start)) return takeTable(lines, start)
  return takeParagraph(lines, start)
}

/**
 * The body of the page.
 *
 * @param markdown the chat
 * @returns HTML elements, with blank lines dropped
 */
export function markdownBody(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const parts: string[] = []
  let index = 0
  while (index < lines.length) {
    if (!lines[index].trim()) {
      index += 1
      continue
    }
    const block = takeBlock(lines, index)
    parts.push(block.html)
    index = block.next > index ? block.next : index + 1
  }
  return parts.join('\n')
}
