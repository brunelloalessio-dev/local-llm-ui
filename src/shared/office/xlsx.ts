import { formatNumber, kindOfFormat, type CellKind } from './cellFormat'
import { xmlPieces } from './xml'

/** Longest text Excel itself allows in a cell, and most sheets read from a workbook. */
const CELL_MAX = 32_767
const SHEETS_MAX = 100

/** Gives the text of a file inside the zip, empty if missing. */
type ReadFile = (name: string) => Promise<string>

/**
 * The texts that cells point to by number.
 *
 * @param xml The content of `xl/sharedStrings.xml`.
 * @returns One string per entry.
 */
function sharedStrings(xml: string): string[] {
  const strings: string[] = []
  let current = ''
  let inText = false
  // Japanese files add the pronunciation next to the word: it is not part of the cell.
  let phonetic = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (inText && !phonetic) current += piece.text
    } else if (piece.name === 't') inText = piece.kind === 'open'
    else if (piece.name === 'rPh') phonetic = piece.kind === 'open'
    else if (piece.name === 'si') {
      if (piece.kind === 'close') strings.push(current)
      current = ''
    }
  }
  return strings
}

/**
 * What the numbers mean for each cell style.
 *
 * @param xml The content of `xl/styles.xml`.
 * @returns One kind per style, in the order cells refer to them.
 */
function styleKinds(xml: string): CellKind[] {
  const codes = new Map<number, string>()
  const kinds: CellKind[] = []
  let inCellStyles = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') continue
    if (piece.name === 'cellXfs') inCellStyles = piece.kind === 'open'
    if (piece.kind !== 'open') continue
    const id = Number(piece.attributes.numFmtId || 0)
    if (piece.name === 'numFmt') codes.set(id, piece.attributes.formatCode || '')
    else if (piece.name === 'xf' && inCellStyles) kinds.push(kindOfFormat(id, codes.get(id)))
  }
  return kinds
}

/**
 * The position of a column from a cell's address.
 *
 * @param address For example `C7`.
 * @returns 0 for column A, or -1 without an address.
 */
function columnOf(address = ''): number {
  const letters = /^[A-Z]{1,3}/.exec(address)?.[0] || ''
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

/**
 * One sheet as lines of cells separated by tabs, empty rows left out.
 * A formula gives the result saved in the file: nothing is calculated here.
 *
 * @param xml The sheet.
 * @param value Turns the stored content of a cell into what to show.
 * @param limit Stops after this many characters.
 */
function sheetText(xml: string, value: (raw: string, type: string, style: number) => string, limit: number): string {
  const lines: string[] = []
  let length = 0
  let row: string[] = []
  let rowLength = 0
  let cell = { column: 0, type: '', style: 0, raw: '' }
  let reading = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (reading) cell.raw += piece.text
    } else if (piece.name === 'v' || piece.name === 't') {
      reading = piece.kind === 'open'
    } else if (piece.name === 'c' && piece.kind === 'open') {
      const column = columnOf(piece.attributes.r)
      cell = {
        column: column < 0 ? row.length : column,
        type: piece.attributes.t || '',
        style: Number(piece.attributes.s || 0),
        raw: ''
      }
    } else if (piece.name === 'c') {
      const shown = cell.raw ? value(cell.raw, cell.type, cell.style) : ''
      // A cell with a line break would otherwise split its row.
      if (shown) {
        while (row.length < Math.min(cell.column, 16_383)) row.push('')
        const flat = shown.slice(0, CELL_MAX).replace(/\s+/g, (space) => (/[\t\r\n]/.test(space) ? ' ' : space))
        row[Math.min(cell.column, 16_383)] = flat
        rowLength += flat.length
        // One endless row must stop here too, not only at its end.
        if (length + rowLength > limit) {
          lines.push(row.join('\t'))
          break
        }
      }
    } else if (piece.name === 'row' && piece.kind === 'close') {
      if (row.length) {
        const line = row.join('\t')
        lines.push(line)
        length += line.length + 1
        if (length > limit) break
      }
      row = []
      rowLength = 0
    }
  }
  return lines.join('\n')
}

/**
 * The text of an Excel workbook, one block per visible sheet with its name.
 * Hidden sheets are left out and counted in a last line; charts and pictures are not read.
 *
 * @param read Reads a file of the zip.
 * @param limit Stops after about this many characters.
 * @returns The text, empty if every sheet is empty.
 */
export async function xlsxText(read: ReadFile, limit: number): Promise<string> {
  const sheets: { name: string; id: string; hidden: boolean }[] = []
  let from1904 = false
  for (const piece of xmlPieces(await read('xl/workbook.xml'))) {
    if (piece.kind !== 'open') continue
    const { attributes } = piece
    if (piece.name === 'workbookPr') from1904 = /^(1|true)$/.test(attributes.date1904 || '')
    if (piece.name !== 'sheet') continue
    const id = Object.entries(attributes).find(([key]) => key.endsWith(':id'))?.[1] || ''
    sheets.push({ name: attributes.name || '', id, hidden: /hidden/i.test(attributes.state || '') })
  }
  if (!sheets.length) throw new Error('Not a workbook')

  const targets = new Map<string, string>()
  for (const piece of xmlPieces(await read('xl/_rels/workbook.xml.rels'))) {
    if (piece.kind !== 'open' || piece.name !== 'Relationship') continue
    const target = piece.attributes.Target || ''
    targets.set(piece.attributes.Id || '', target.startsWith('/') ? target.slice(1) : `xl/${target}`)
  }
  const strings = sharedStrings(await read('xl/sharedStrings.xml'))
  const kinds = styleKinds(await read('xl/styles.xml'))

  /**
   * What a cell shows.
   *
   * @param raw Its stored content.
   * @param type Excel's cell type, empty for numbers.
   * @param style Index of its style.
   */
  const value = (raw: string, type: string, style: number) => {
    if (type === 'b') return raw === '1' ? 'VERO' : 'FALSO'
    if (type === 'e' || type === 'd') return raw
    const text = type === 's' ? strings[Number(raw)] || '' : raw
    if (type === 's' || type === 'str' || type === 'inlineStr')
      return text.replace(/_x([0-9A-F]{4})_/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    return formatNumber(raw, kinds[style] || 'number', from1904)
  }

  const blocks: string[] = []
  let left = limit
  for (const sheet of sheets.filter((item) => !item.hidden).slice(0, SHEETS_MAX)) {
    if (left < 0) break
    const body = sheetText(await read(targets.get(sheet.id) || ''), value, left)
    if (!body) continue
    blocks.push(`Foglio «${sheet.name}»\n${body}`)
    left -= body.length
  }
  const hidden = sheets.filter((item) => item.hidden).length
  if (blocks.length && hidden) blocks.push(`Fogli nascosti non letti: ${hidden}.`)
  return blocks.join('\n\n')
}
