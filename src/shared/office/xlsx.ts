import { formatNumber, kindOfFormat, type CellKind } from './cellFormat'
import { chartText } from './chart'
import { attributeOf } from './docx'
import { xmlPieces } from './xml'
import type { ZipReader } from './zip'

/** Longest text Excel itself allows in a cell, and most sheets read from a workbook. */
const CELL_MAX = 32_767
const SHEETS_MAX = 100
/** Most merged areas, columns of one area and charts read: a file made on purpose may hold millions. */
const MERGES_MAX = 2000
const MERGE_COLUMNS_MAX = 50
const CHARTS_MAX = 30
const COMMENTS_MAX = 500

/** An area of merged cells, rows from 1 and columns from 0, both ends included. */
type Merge = { top: number; left: number; bottom: number; right: number }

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
 * The row of a cell's address.
 *
 * @param address For example `C7`.
 * @returns 7, or 0 without a number.
 */
const rowOf = (address = ''): number => Number(/\d+$/.exec(address)?.[0] ?? 0)

/**
 * The merged areas of a sheet, read before its cells because Excel writes them after.
 *
 * @param xml The sheet.
 * @returns The areas, at most `MERGES_MAX`.
 */
function mergesOf(xml: string): Merge[] {
  const merges: Merge[] = []
  for (const match of xml.matchAll(/<(?:\w+:)?mergeCell\s+ref="([A-Z]{1,3}\d+):([A-Z]{1,3}\d+)"/g)) {
    const [, from, to] = match
    merges.push({ top: rowOf(from), left: columnOf(from), bottom: rowOf(to), right: columnOf(to) })
    if (merges.length >= MERGES_MAX) break
  }
  return merges
}

/**
 * Repeats the value of each merged area in the other cells of the area that are in this row, so a label
 * spanning several rows or columns is read next to each value it belongs to.
 *
 * @param row The cells of the row, by column.
 * @param number The row's number, from 1.
 * @param merges The merged areas of the sheet.
 * @param values The value found at the top left of each area, by its index.
 */
function fillMerged(row: string[], number: number, merges: Merge[], values: Map<number, string>): void {
  merges.forEach((merge, index) => {
    const value = values.get(index)
    if (!value || number < merge.top || number > merge.bottom) return
    for (let column = merge.left; column <= Math.min(merge.right, merge.left + MERGE_COLUMNS_MAX); column += 1) {
      while (row.length < column) row.push('')
      if (!row[column]) row[column] = value
    }
  })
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
  let rowNumber = 0
  let cell = { column: 0, type: '', style: 0, raw: '' }
  let reading = false
  const merges = mergesOf(xml)
  const mergeStarts = new Map(merges.map((merge, index) => [`${merge.top}:${merge.left}`, index]))
  const mergeValues = new Map<number, string>()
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
        const top = mergeStarts.get(`${rowNumber}:${cell.column}`)
        if (top !== undefined) mergeValues.set(top, flat)
        // One endless row must stop here too, not only at its end.
        if (length + rowLength > limit) {
          lines.push(row.join('\t'))
          break
        }
      }
    } else if (piece.name === 'row' && piece.kind === 'open') {
      rowNumber = Number(attributeOf(piece, 'r')) || rowNumber + 1
    } else if (piece.name === 'row' && piece.kind === 'close') {
      if (merges.length) fillMerged(row, rowNumber, merges, mergeValues)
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
 * Where the files a part points to are, from its relationships: `xl/worksheets/sheet1.xml` looks in
 * `xl/worksheets/_rels/sheet1.xml.rels`.
 *
 * @param read Reads a file of the zip.
 * @param part The part.
 * @returns The full name of each target, by the type of the relationship (its last word).
 */
async function relationsOf(read: ZipReader, part: string): Promise<Map<string, string>> {
  const folder = part.slice(0, part.lastIndexOf('/') + 1)
  const found = new Map<string, string>()
  for (const piece of xmlPieces(await read(`${folder}_rels/${part.slice(folder.length)}.rels`))) {
    if (piece.kind !== 'open' || piece.name !== 'Relationship') continue
    const target = piece.attributes.Target || ''
    const type = (piece.attributes.Type || '').split('/').pop() || ''
    const parts = (target.startsWith('/') ? target.slice(1) : `${folder}${target}`).split('/')
    // `../comments1.xml` from `xl/worksheets/` is `xl/comments1.xml`.
    const resolved: string[] = []
    for (const step of parts) {
      if (step === '..') resolved.pop()
      else if (step !== '.') resolved.push(step)
    }
    if (!found.has(type)) found.set(type, resolved.join('/'))
  }
  return found
}

/**
 * The notes left on the cells of a sheet, with the cell and who wrote them.
 *
 * @param xml The content of `xl/commentsN.xml`.
 * @returns One line per note, at most `COMMENTS_MAX`.
 */
function cellComments(xml: string): string[] {
  const authors: string[] = []
  const lines: string[] = []
  let author = ''
  let inAuthor = false
  let current: { ref: string; author: string; text: string } | null = null
  let inText = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (inAuthor) author += piece.text
      else if (current && inText) current.text += piece.text
    } else if (piece.name === 'author') {
      if (piece.kind === 'close') authors.push(author)
      inAuthor = piece.kind === 'open'
      author = ''
    } else if (piece.name === 'comment') {
      if (piece.kind === 'open')
        current = {
          ref: piece.attributes.ref || '',
          author: authors[Number(piece.attributes.authorId)] || '',
          text: ''
        }
      else if (current?.text.trim() && lines.length < COMMENTS_MAX) {
        const who = current.author ? ` (${current.author.trim()})` : ''
        lines.push(`${current.ref}${who}: ${current.text.replace(/\s+/g, ' ').trim()}`)
      }
      if (piece.kind === 'close') current = null
    } else if (piece.name === 't') inText = piece.kind === 'open'
  }
  return lines
}

/**
 * The text of an Excel workbook, one block per sheet with its name: the visible ones first, then the hidden
 * ones, marked as such. Cells merged into one area repeat its value; the notes on the cells follow their
 * sheet, and the charts close the text. Pictures are not read.
 *
 * @param read Reads a file of the zip.
 * @param limit Stops after about this many characters.
 * @returns The text, empty if every sheet is empty.
 */
export async function xlsxText(read: ZipReader, limit: number): Promise<string> {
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
  const ordered = [...sheets.filter((item) => !item.hidden), ...sheets.filter((item) => item.hidden)]
  for (const sheet of ordered.slice(0, SHEETS_MAX)) {
    if (left < 0) break
    const part = targets.get(sheet.id) || ''
    const body = sheetText(await read(part), value, left)
    const comments = part ? cellComments(await read((await relationsOf(read, part)).get('comments') ?? '')) : []
    if (!body && !comments.length) continue
    const title = sheet.hidden ? `Foglio nascosto «${sheet.name}»` : `Foglio «${sheet.name}»`
    const notes = comments.length ? `\nCommenti del foglio:\n${comments.join('\n')}` : ''
    blocks.push(`${title}\n${body}${notes}`)
    left -= body.length + notes.length
  }
  const charts: string[] = []
  const names = read.names
    .filter((name) => /^xl\/charts\/chart\d+\.xml$/.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  for (const name of names.slice(0, CHARTS_MAX)) {
    const text = chartText(await read(name))
    if (text) charts.push(text)
  }
  if (blocks.length && charts.length) blocks.push(`— Grafici —\n${charts.join('\n')}`)
  return blocks.join('\n\n')
}
