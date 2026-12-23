/** The page a text written with Fioca is printed from: A4, black on white, titles and lists. Logic only. */
import { escapeHtml } from './chatPdf'
import { readWriting, type WritingBlock, type WritingKind } from './writing'

const CSS = `
@page { size: A4; margin: 25mm 22mm; }
body { font: 11.5pt/1.5 "Times New Roman", "Liberation Serif", Georgia, serif; color: #000; margin: 0; }
h1 { font-size: 18pt; line-height: 1.25; margin: 0 0 4mm; }
h2 { font-size: 14pt; line-height: 1.3; margin: 6mm 0 2mm; }
h1, h2 { break-after: avoid; }
p { margin: 0 0 3mm; min-height: 1.5em; orphans: 2; widows: 2; }
ul, ol { margin: 0 0 3mm; padding-left: 7mm; }
li { margin: 0 0 1mm; }
`

const TAGS: Record<WritingKind, string> = { p: 'p', h1: 'h1', h2: 'h2', bullet: 'li', number: 'li' }
const LISTS: Partial<Record<WritingKind, string>> = { bullet: 'ul', number: 'ol' }

/** The words of a block with their look. ! Every word is escaped, and the page is loaded with scripts off. */
const inside = (block: WritingBlock): string =>
  block.runs
    .map(({ text, bold, italic }) => {
      const words = escapeHtml(text).replace(/\n/g, '<br>')
      const slanted = italic ? `<em>${words}</em>` : words
      return bold ? `<strong>${slanted}</strong>` : slanted
    })
    .join('')

/**
 * The whole page of a text.
 *
 * @param text - the text, as it is kept
 * @returns the HTML document
 */
export function writingHtml(text: string): string {
  const blocks = readWriting(text)
  const body = blocks.map((block, index) => {
    const list = LISTS[block.kind]
    const opens = list && blocks[index - 1]?.kind !== block.kind ? `<${list}>` : ''
    const closes = list && blocks[index + 1]?.kind !== block.kind ? `</${list}>` : ''
    return `${opens}<${TAGS[block.kind]}>${inside(block)}</${TAGS[block.kind]}>${closes}`
  })
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body.join('')}</body></html>`
}
