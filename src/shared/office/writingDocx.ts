/**
 * Writes a text written with Fioca as a Word file (.docx) with real titles and lists: Word and Pages show them in the
 * outline and carry on the numbers. Logic only, with no library.
 */
import { readWriting, type WritingBlock, type WritingKind } from '../writing'
import { zipOf } from './zipWrite'

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const PART = 'application/vnd.openxmlformats-officedocument.wordprocessingml'

/** Text safe inside an element, without the characters XML does not allow. */
const safe = (text: string): string =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const STYLE_OF: Record<WritingKind, string> = {
  p: '',
  h1: 'Heading1',
  h2: 'Heading2',
  bullet: 'ListParagraph',
  number: 'ListParagraph'
}

/**
 * One paragraph.
 *
 * @param block - the block
 * @param list - the number of its list, 0 for none
 * @returns the XML
 */
function paragraph(block: WritingBlock, list: number): string {
  const style = STYLE_OF[block.kind] ? `<w:pStyle w:val="${STYLE_OF[block.kind]}"/>` : ''
  const numbers = list ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${list}"/></w:numPr>` : ''
  const runs = block.runs.map(({ text, bold, italic }) => {
    const look = (bold ? '<w:b/>' : '') + (italic ? '<w:i/>' : '')
    const lines = text.split('\n').map((line) => `<w:t xml:space="preserve">${safe(line)}</w:t>`)
    return `<w:r>${look && `<w:rPr>${look}</w:rPr>`}${lines.join('<w:br/>')}</w:r>`
  })
  return `<w:p>${style || numbers ? `<w:pPr>${style}${numbers}</w:pPr>` : ''}${runs.join('')}</w:p>`
}

/** A paragraph style. @param id its name in the file @param name the one Word knows @param look its properties */
const style = (id: string, name: string, look: string): string =>
  `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>` +
  `${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:qFormat/>${look}</w:style>`

/** A title style. ! `outlineLvl` is what makes it a title for Word and Pages, not its size. */
const title = (level: 1 | 2, size: number, above: number): string =>
  style(
    `Heading${level}`,
    `heading ${level}`,
    `<w:pPr><w:keepNext/><w:spacing w:before="${above}" w:after="120"/><w:outlineLvl w:val="${level - 1}"/></w:pPr>` +
      `<w:rPr><w:b/><w:sz w:val="${size}"/></w:rPr>`
  )

const STYLES =
  `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" ` +
  'w:cs="Times New Roman"/><w:sz w:val="23"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>' +
  '<w:spacing w:after="160" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
  style('Normal', 'Normal', '') +
  title(1, 36, 0) +
  title(2, 28, 320) +
  style('ListParagraph', 'List Paragraph', '<w:pPr><w:spacing w:after="60"/><w:ind w:left="720"/></w:pPr>') +
  '</w:styles>'

/** The look of a list: dots or numbers. @param id its number in the file */
const listLook = (id: number, format: string, mark: string): string =>
  `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/>` +
  `<w:numFmt w:val="${format}"/><w:lvlText w:val="${mark}"/><w:lvlJc w:val="left"/>` +
  '<w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>'

/**
 * The lists of the file. Each numbered one is its own, or the second would carry on from the first.
 *
 * @param kinds - what each list is, in order
 * @returns the part
 */
const numbering = (kinds: WritingKind[]): string =>
  `${HEAD}<w:numbering ${NS}>${listLook(0, 'bullet', '•')}${listLook(1, 'decimal', '%1.')}` +
  kinds
    .map(
      (kind, index) =>
        `<w:num w:numId="${index + 1}"><w:abstractNumId w:val="${kind === 'number' ? 1 : 0}"/>` +
        '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>'
    )
    .join('') +
  '</w:numbering>'

/**
 * A Word document from a text.
 *
 * @param text - the text, as it is kept
 * @returns the bytes of the .docx
 * @example writingDocx('# Titolo\n\nCiao').length > 0 // true
 */
export function writingDocx(text: string): Uint8Array {
  const blocks = readWriting(text)
  const lists: WritingKind[] = []
  const body = blocks.map((block, index) => {
    const listed = block.kind === 'bullet' || block.kind === 'number'
    if (listed && blocks[index - 1]?.kind !== block.kind) lists.push(block.kind)
    return paragraph(block, listed ? lists.length : 0)
  })
  const override = (part: string, kind: string) =>
    `<Override PartName="/word/${part}.xml" ContentType="${PART}.${kind}+xml"/>`
  const link = (id: string, kind: string, target: string) =>
    `<Relationship Id="${id}" Type="${OFFICE}/${kind}" Target="${target}"/>`
  const links = (inside: string) =>
    `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${inside}</Relationships>`
  return zipOf([
    [
      '[Content_Types].xml',
      `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        `${override('document', 'document.main')}${override('styles', 'styles')}${override('numbering', 'numbering')}</Types>`
    ],
    ['_rels/.rels', links(link('rId1', 'officeDocument', 'word/document.xml'))],
    [
      'word/_rels/document.xml.rels',
      links(link('rId1', 'styles', 'styles.xml') + link('rId2', 'numbering', 'numbering.xml'))
    ],
    ['word/styles.xml', STYLES],
    ['word/numbering.xml', numbering(lists)],
    [
      'word/document.xml',
      `${HEAD}<w:document ${NS}><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>` +
        '<w:pgMar w:top="1417" w:right="1247" w:bottom="1417" w:left="1247" w:header="708" w:footer="708" w:gutter="0"/>' +
        '</w:sectPr></w:body></w:document>'
    ]
  ])
}
