/**
 * A Word file with fields to fill in, written as «[Nome]» or «{{Nome}}»: which ones there are, and the same file with
 * the values in their place. Styles, tables, pictures and headers stay as they are. Logic only.
 *
 * ! Word cuts a word in pieces as it pleases (a correction, a change of language): «[No» and «me]» can be two runs. A
 * field is looked for in the words of the whole paragraph; its value goes where it starts, with the look it has there.
 */
import { TEMPLATE_FIELD_LENGTH, TEMPLATE_FIELDS_MAX, TEMPLATE_VALUE_MAX } from '../limits'
import { fold } from '../memorySearch'
import { isText } from '../validate'
import { decode, encode, sentences, TEXT_PARTS } from './docxTranslate'
import { openZip } from './zip'
import { zipOf } from './zipWrite'

/** «{{Nome}}», or «[Nome]» when it starts with a letter: «[1]» is a note, «[…]» a cut. */
const FIELD = /\{\{\s*([^{}\n]+?)\s*\}\}|\[\s*(\p{L}[^[\]\n]*?)\s*\]/gu

/** What tells a field from the others: the same name in capitals, or with one more space, is the same field. */
export const fieldKey = (name: string): string =>
  fold(name)
    .replace(/[\s_]+/g, ' ')
    .trim()

/** A Word template, opened once and filled many times. */
export type Template = {
  /** The names of the fields, as they are written the first time, in the order of the document. */
  fields: string[]
  /** Whether some of them are in a header, a footer or a note, which one file has only once. */
  around: boolean
  files: [name: string, content: string | Uint8Array][]
}

/** The fields of a text, with where they are. */
const fieldsIn = (text: string) =>
  [...text.matchAll(FIELD)].flatMap((match) => {
    const name = match[1] ?? match[2]
    return name.length <= TEMPLATE_FIELD_LENGTH
      ? [{ name, start: match.index, end: match.index + match[0].length }]
      : []
  })

/**
 * Opens a template.
 *
 * @param file - the .docx
 * @returns its fields and its parts
 * @throws If it is not a Word file.
 */
export async function openTemplate(file: Uint8Array): Promise<Template> {
  const read = openZip(file)
  if (!read.names.includes('word/document.xml')) throw new Error('Not a Word document')
  const files: Template['files'] = []
  const found = new Map<string, string>()
  let around = false
  // The body first: its fields come first in the list.
  const names = [...read.names].sort((a, b) => Number(b === 'word/document.xml') - Number(a === 'word/document.xml'))
  for (const name of names) {
    if (!TEXT_PARTS.test(name)) {
      files.push([name, await read.bytes(name)])
      continue
    }
    const xml = await read(name)
    files.push([name, xml])
    for (const pieces of sentences(xml))
      for (const field of fieldsIn(decode(pieces.map(({ start, end }) => xml.slice(start, end)).join('')))) {
        if (!found.has(fieldKey(field.name))) found.set(fieldKey(field.name), field.name)
        if (name !== 'word/document.xml') around = true
      }
  }
  // Word wants the list of the parts first, where it was.
  files.sort((a, b) => read.names.indexOf(a[0]) - read.names.indexOf(b[0]))
  return { fields: [...found.values()].slice(0, TEMPLATE_FIELDS_MAX), around, files }
}

/** A value as the content of a `w:t`; a new line in the cell is one in the document. */
const written = (text: string): string => text.split('\n').map(encode).join('</w:t><w:br/><w:t xml:space="preserve">')

/**
 * Puts the values in a part of the file.
 *
 * @param xml - the part
 * @param values - by `fieldKey`; a field without one stays as it is written
 * @returns the part filled
 */
export function filledXml(xml: string, values: Map<string, string>): string {
  const changes: { tag: number; end: number; content: string }[] = []
  for (const pieces of sentences(xml)) {
    const words = pieces.map(({ start, end }) => decode(xml.slice(start, end)))
    const fields = fieldsIn(words.join('')).filter(({ name }) => values.has(fieldKey(name)))
    if (!fields.length) continue
    let from = 0
    for (const [index, text] of words.entries()) {
      const to = from + text.length
      let content = ''
      let at = from
      for (const field of fields) {
        if (field.end <= from || field.start >= to) continue
        content += encode(text.slice(at - from, Math.max(field.start, at) - from))
        // The value goes only in the piece where the field starts.
        if (field.start >= from)
          content += written((values.get(fieldKey(field.name)) ?? '').slice(0, TEMPLATE_VALUE_MAX))
        at = Math.min(field.end, to)
      }
      if (at > from) changes.push({ ...pieces[index], content: content + encode(text.slice(at - from)) })
      from = to
    }
  }
  let made = ''
  let at = 0
  for (const { tag, end, content } of changes.sort((a, b) => a.tag - b.tag)) {
    // ! Without `preserve` Word drops the spaces at the two ends, and two words become one.
    made += `${xml.slice(at, tag)}<w:t xml:space="preserve">${content}`
    at = end
  }
  return made + xml.slice(at)
}

/** The template filled with one row. @param values - by `fieldKey` @returns the bytes of the Word file */
export const filledDocx = ({ files }: Template, values: Map<string, string>): Uint8Array =>
  zipOf(
    files.map(([name, content]): [string, string | Uint8Array] => [
      name,
      isText(content) ? filledXml(content, values) : content
    ])
  )

/** The words of the template filled with one row, to look at before making the files: a paragraph a line. */
export function filledText({ files }: Template, values: Map<string, string>): string {
  const body = files.find(([name]) => name === 'word/document.xml')?.[1]
  if (!isText(body)) return ''
  const xml = filledXml(body, values)
  return sentences(xml)
    .map((pieces) => decode(pieces.map(({ start, end }) => xml.slice(start, end)).join('')))
    .join('\n')
}

/** What must be only once in a file, taken out of the second copy on: bookmarks, and the names Word gives to paragraphs. */
const once = (xml: string, copy: number): string =>
  copy === 0
    ? xml
    : xml
        .replace(/<w:bookmark(?:Start|End)\b[^>]*\/>/g, '')
        .replace(/\sw14:(?:paraId|textId)="[^"]*"/g, '')
        .replace(
          /(<wp:docPr\b[^>]*?\sid=")(\d+)"/g,
          (_all, head: string, id: string) => `${head}${Number(id) + copy * 1000}"`
        )

/** Makes the first paragraph of a copy start on a new page. A table cannot: a small empty paragraph goes before it. */
function onNewPage(xml: string): string {
  const turn = '<w:pageBreakBefore/>'
  const first = /^\s*<w:p(?:\s[^>]*)?>/.exec(xml)
  if (!first)
    return `<w:p><w:pPr>${turn}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>${xml}`
  const rest = xml.slice(first[0].length)
  const look = /^\s*<w:pPr>((?:<w:pStyle\b[^>]*\/>|<w:keepNext\b[^>]*\/>|<w:keepLines\b[^>]*\/>)*)/.exec(rest)
  // The order of what is inside `pPr` is fixed: Word refuses a file that changes it.
  return look
    ? `${first[0]}<w:pPr>${look[1]}${turn}${rest.slice(look[0].length)}`
    : `${first[0]}<w:pPr>${turn}</w:pPr>${rest}`
}

/**
 * One Word file with a copy for each row, each on a new page.
 *
 * ! Only for a template whose fields are all in the body: headers and notes are there once for the whole file.
 *
 * @param template - the template
 * @param rows - the values of each row, by `fieldKey`
 * @returns the bytes of the Word file
 */
export function filledTogether({ files }: Template, rows: Map<string, string>[]): Uint8Array {
  return zipOf(
    files.map(([name, content]): [string, string | Uint8Array] => {
      if (name !== 'word/document.xml' || !isText(content)) return [name, content]
      const from = /<w:body(?:\s[^>]*)?>/.exec(content)
      const to = content.lastIndexOf('</w:body>')
      if (!from || to < 0) return [name, content]
      const start = from.index + from[0].length
      // The last `sectPr` says how the pages are: one for all.
      const section = content.lastIndexOf('<w:sectPr', to)
      const own = section > start && !content.slice(section, to).includes('</w:p>') ? section : to
      const body = content.slice(start, own)
      const copies = rows.map((values, copy) => {
        const filled = once(filledXml(body, values), copy)
        return copy === 0 ? filled : onNewPage(filled)
      })
      return [name, content.slice(0, start) + copies.join('') + content.slice(own)]
    })
  )
}
