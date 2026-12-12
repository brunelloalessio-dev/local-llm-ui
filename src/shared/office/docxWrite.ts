/**
 * Writes a Word file (.docx) from the Markdown of a chat: headings, lists, quotes, code and plain paragraphs.
 * Logic only, with no Electron and no DOM. The zip is written without compression (`stored`), which Word reads fine.
 */

/** The table the checksum of each file in the zip is computed from. */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

/**
 * The CRC-32 of some bytes, as a zip wants it.
 *
 * @param bytes - the file
 * @returns the checksum, unsigned
 */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/**
 * A zip file with the given files, stored and not compressed.
 *
 * @param files - name and text of each file
 * @returns the bytes of the zip
 */
export function storedZip(files: { name: string; text: string }[]): Uint8Array {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const directory: Uint8Array[] = []
  let offset = 0
  for (const file of files) {
    const name = encoder.encode(file.name)
    const data = encoder.encode(file.text)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    // Bit 11: the names are UTF-8.
    local.setUint16(6, 0x0800, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, data.length, true)
    local.setUint16(26, name.length, true)
    parts.push(new Uint8Array(local.buffer), name, data)
    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    entry.setUint16(6, 20, true)
    entry.setUint16(8, 0x0800, true)
    entry.setUint32(16, crc, true)
    entry.setUint32(20, data.length, true)
    entry.setUint32(24, data.length, true)
    entry.setUint16(28, name.length, true)
    entry.setUint32(42, offset, true)
    directory.push(new Uint8Array(entry.buffer), name)
    offset += 30 + name.length + data.length
  }
  const size = directory.reduce((sum, piece) => sum + piece.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  const all = [...parts, ...directory, new Uint8Array(end.buffer)]
  const out = new Uint8Array(all.reduce((sum, piece) => sum + piece.length, 0))
  let at = 0
  for (const piece of all) {
    out.set(piece, at)
    at += piece.length
  }
  return out
}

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
  const border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
    .map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`)
    .join('')
  const xml = rows.map((cells, index) => {
    const row = cells.map((cell) => `<w:tc>${paragraph(cell, { bold: index === 0 })}</w:tc>`).join('')
    return `<w:tr>${row}</w:tr>`
  })
  // A paragraph after the table: Word wants one between a table and whatever comes next.
  return `<w:tbl><w:tblPr><w:tblBorders>${border}</w:tblBorders></w:tblPr><w:tblGrid>${'<w:gridCol/>'.repeat(columns)}</w:tblGrid>${xml.join('')}</w:tbl>${paragraph('')}`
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
  return storedZip([
    {
      name: '[Content_Types].xml',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
    },
    {
      name: '_rels/.rels',
      text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
    },
    {
      name: 'word/document.xml',
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${body(markdown)}</w:body></w:document>`
    }
  ])
}
