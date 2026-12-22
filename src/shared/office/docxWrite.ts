/**
 * Writes a Word file (.docx) from the Markdown of a chat: headings, lists, quotes, code and plain paragraphs.
 * Logic only, with no Electron and no DOM.
 */
import { zipOf } from './zipWrite'

/**
 * Text that is safe inside an XML element.
 *
 * @param text - any text
 * @returns the text without characters XML does not allow or that would start a tag
 */
function xmlText(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * One Word paragraph.
 *
 * @param text - its words
 * @param options - `size` in half points, `bold`, `mono` for code, `indent` in twentieths of a point
 * @returns the XML of the paragraph
 */
function paragraph(
  text: string,
  options: { size?: number; bold?: boolean; mono?: boolean; indent?: number } = {}
): string {
  const props = [
    options.bold ? '<w:b/>' : '',
    options.mono ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : '',
    options.size ? `<w:sz w:val="${options.size}"/>` : ''
  ].join('')
  const indent = options.indent ? `<w:pPr><w:ind w:left="${options.indent}"/></w:pPr>` : ''
  return `<w:p>${indent}<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${xmlText(text)}</w:t></w:r></w:p>`
}

/** How wide a table is, in twentieths of a point: the text of a page with the usual margins. */
const TABLE_WIDTH = 9000

/**
 * A Word table from the lines of a Markdown table.
 *
 * @param lines - the lines, each starting with `|`; the line of dashes under the header is skipped
 * @returns the XML of the table, the first row in bold
 */
function table(lines: string[]): string {
  const rows = lines
    // Only the line under the header is the line of dashes; a data row made of dashes is kept.
    .filter((line, index) => !(index === 1 && /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-')))
    .map((line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim().replace(/\*\*(.+?)\*\*/g, '$1'))
    )
  if (!rows.length) return ''
  const columns = Math.max(...rows.map((cells) => cells.length))
  const width = Math.floor(TABLE_WIDTH / columns)
  const border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`)
    .join('')
  const xml = rows.map((cells, index) => {
    const row = cells
      .map(
        (cell) =>
          `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/></w:tcPr>${paragraph(cell, { bold: index === 0 })}</w:tc>`
      )
      .join('')
    return `<w:tr>${row}</w:tr>`
  })
  // ! Every column says how wide it is: without it Pages makes them as narrow as a letter (22/12/2026).
  // A paragraph after the table: Word wants one between a table and whatever comes next.
  return `<w:tbl><w:tblPr><w:tblW w:w="${width * columns}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(columns)}</w:tblGrid>${xml.join('')}</w:tbl>${paragraph('')}`
}

/**
 * The paragraphs of a Markdown text.
 *
 * @param markdown - the chat
 * @returns the XML of the body
 */
function body(markdown: string): string {
  const out: string[] = []
  let code = false
  let pending: string[] = []
  /** Writes the table collected so far, if there is one. */
  const flushTable = () => {
    if (pending.length) out.push(table(pending))
    pending = []
  }
  for (const raw of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    if (!code && raw.trimStart().startsWith('|')) {
      pending.push(raw)
      continue
    }
    flushTable()
    if (raw.startsWith('```')) {
      code = !code
      continue
    }
    if (code) {
      out.push(paragraph(raw, { mono: true, size: 20, indent: 360 }))
      continue
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(raw)
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(raw)
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(raw)
    const quote = /^>\s?(.*)$/.exec(raw)
    if (heading) out.push(paragraph(heading[2], { bold: true, size: heading[1].length === 1 ? 36 : 28 }))
    else if (bullet) out.push(paragraph(`• ${bullet[1]}`, { indent: 360 }))
    else if (numbered) out.push(paragraph(`${numbered[1]}. ${numbered[2]}`, { indent: 360 }))
    else if (quote) out.push(paragraph(quote[1], { indent: 540 }))
    else out.push(paragraph(raw.replace(/\*\*(.+?)\*\*/g, '$1')))
  }
  flushTable()
  return out.join('')
}

/**
 * A Word document with the text of a chat.
 *
 * @param markdown - the chat, as `chatText` writes it
 * @returns the bytes of the .docx
 * @example docxFromMarkdown('# Titolo\n\nCiao').length > 0 // true
 */
export function docxFromMarkdown(markdown: string): Uint8Array {
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  return zipOf([
    [
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    ],
    [
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
    ],
    [
      'word/document.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${body(markdown)}</w:body></w:document>`
    ]
  ])
}
