import type { Expenses, ExpenseRow } from '../expenses'
import { SHEET_NAME_MAX } from '../limits'

/** The characters a sheet name may not hold. */
const SHEET_FORBIDDEN = /[\\/?*[\]:]/g

/**
 * A name a spreadsheet accepts for a sheet: no `\ / ? * [ ] :`, at most 31 characters, never one already used.
 *
 * @param wanted - the category the sheet is for
 * @param taken - the names already given
 * @returns the name to use
 * @example sheetName('Mutuo/casa', []) // 'Mutuo casa'
 */
export function sheetName(wanted: string, taken: string[]): string {
  // Excel refuses a name that starts or ends with an apostrophe and the reserved name «History».
  const cleaned = wanted
    .replace(SHEET_FORBIDDEN, ' ')
    .replace(/^['\s]+|['\s]+$/g, '')
    .slice(0, SHEET_NAME_MAX)
  const base = !cleaned || cleaned.toLowerCase() === 'history' ? 'Altro' : cleaned
  const used = new Set(taken.map((name) => name.toLowerCase()))
  let name = base
  for (let n = 2; used.has(name.toLowerCase()); n += 1) {
    const tail = ` ${n}`
    name = base.slice(0, SHEET_NAME_MAX - tail.length) + tail
  }
  return name
}

/** Escapes text for an XML element. Control characters a spreadsheet rejects are dropped. */
const xml = (text: string): string =>
  text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** The letter of a column: 0 is A. */
const letter = (index: number): string => String.fromCharCode(65 + index)

/** A cell with text. Inline text is never read as a formula, whatever it starts with. */
const textCell = (at: string, value: string): string =>
  `<c r="${at}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`

/** A cell with an amount in euros, shown with two decimals (built-in format 4). */
const amountCell = (at: string, cents: number): string => `<c r="${at}" s="1"><v>${cents / 100}</v></c>`

/**
 * One sheet: a header, the rows and, when asked, a total line.
 *
 * @param rows - the expenses to list
 * @param totalLabel - when given, a last line with this word and the sum
 * @returns the XML of the sheet
 */
function sheetXml(rows: ExpenseRow[], totalLabel?: string): string {
  const lines: string[][] = [['Data', 'Voce', 'Categoria', 'Importo']]
  const cellsOf = (row: ExpenseRow, line: number): string =>
    textCell(`A${line}`, row.date) +
    textCell(`B${line}`, row.what) +
    textCell(`C${line}`, row.category) +
    amountCell(`D${line}`, row.cents)
  const body = rows.map((row, index) => `<row r="${index + 2}">${cellsOf(row, index + 2)}</row>`)
  const head = `<row r="1">${lines[0].map((word, index) => textCell(`${letter(index)}1`, word)).join('')}</row>`
  if (totalLabel !== undefined) {
    const line = rows.length + 2
    const sum = rows.reduce((total, row) => total + row.cents, 0)
    body.push(`<row r="${line}">${textCell(`C${line}`, totalLabel)}${amountCell(`D${line}`, sum)}</row>`)
  }
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="3" width="30" customWidth="1"/><col min="4" max="4" width="14" customWidth="1"/></cols><sheetData>${head}${body.join('')}</sheetData></worksheet>`
  )
}

/** The table of CRC-32 values the zip format wants. */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

/** CRC-32 of some bytes. */
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Writes a 2 or 4 byte little-endian number into a header. */
function put(view: DataView, at: number, value: number, size: 2 | 4): void {
  if (size === 4) view.setUint32(at, value, true)
  else view.setUint16(at, value, true)
}

/**
 * A zip file with the files stored as they are, which is all a workbook needs.
 *
 * @param files - name and text of each file
 * @returns the bytes of the zip
 */
function zipOf(files: [string, string][]): Uint8Array {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name)
    const data = encoder.encode(text)
    const crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    // Signature, version 20, flag 0x0800 (UTF-8 names), method 0 (stored), 1980-01-01 as time and date.
    for (const [at, value, size] of [
      [0, 0x04034b50, 4],
      [4, 20, 2],
      [6, 0x0800, 2],
      [12, 0x21, 2],
      [14, crc, 4],
      [18, data.length, 4],
      [22, data.length, 4],
      [26, nameBytes.length, 2]
    ] as const)
      put(local, at, value, size)
    const entry = new DataView(new ArrayBuffer(46))
    for (const [at, value, size] of [
      [0, 0x02014b50, 4],
      [4, 20, 2],
      [6, 20, 2],
      [8, 0x0800, 2],
      [14, 0x21, 2],
      [16, crc, 4],
      [20, data.length, 4],
      [24, data.length, 4],
      [28, nameBytes.length, 2],
      [42, offset, 4]
    ] as const)
      put(entry, at, value, size)
    parts.push(new Uint8Array(local.buffer), nameBytes, data)
    central.push(new Uint8Array(entry.buffer), nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const centralSize = central.reduce((total, part) => total + part.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, centralSize, true)
  end.setUint32(16, offset, true)
  const all = [...parts, ...central, new Uint8Array(end.buffer)]
  const bytes = new Uint8Array(all.reduce((total, part) => total + part.length, 0))
  let at = 0
  for (const part of all) {
    bytes.set(part, at)
    at += part.length
  }
  return bytes
}

/**
 * The expenses as an .xlsx workbook: the sheet «Tutte» with every row, then one sheet per category with
 * its rows and the total. Amounts are numbers, so the spreadsheet can add them up again. Written by hand
 * so that no spreadsheet library travels with the page.
 *
 * @param table - the expenses, as drawn on screen
 * @returns the bytes of the file
 */
export function expensesWorkbook(table: Expenses): Uint8Array {
  const names = ['Tutte']
  const sheets: string[] = [sheetXml(table.rows)]
  for (const total of table.totals) {
    const name = sheetName(total.category, names)
    names.push(name)
    sheets.push(
      sheetXml(
        table.rows.filter((row) => row.category === total.category),
        'Totale'
      )
    )
  }
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  return zipOf([
    [
      '[Content_Types].xml',
      `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`
    ],
    [
      '_rels/.rels',
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`
    ],
    [
      'xl/workbook.xml',
      `${head}<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${names.map((name, i) => `<sheet name="${xml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`
    ],
    [
      'xl/styles.xml',
      `${head}<styleSheet xmlns="${ns}"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`
    ],
    ...sheets.map((sheet, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheet])
  ])
}
