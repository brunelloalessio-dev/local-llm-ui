/** Writes a letter as a Word file (.docx): A4, laid out like the printed one. Logic only, with no library. */
import { placeAndDate, signerOf, subjectLine, type Letter } from '../letter'
import { zipOf } from './zipWrite'

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006'
/** The right column, in twentieths of a point: a little past the middle of the sheet. */
const RIGHT = 5000
/** The width of the signature on paper, in the units of Word (360,000 for a centimetre). */
const SIGNATURE_WIDTH = 5 * 360_000

/** The picture of a signature, and its height for every unit of width. */
type Picture = { src: string; shape: number }

/** Text safe inside an element, without the characters XML does not allow. */
const safe = (text: string): string =>
  text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

/**
 * A paragraph; a line break in the text is one on the paper too.
 *
 * @param text - its words
 * @param look - space above in twentieths of a point, and whether it is bold, justified or on the right
 * @returns the XML
 */
function paragraph(
  text: string,
  look: { above?: number; bold?: boolean; justified?: boolean; right?: boolean } = {}
): string {
  const place =
    `<w:spacing w:before="${look.above ?? 0}" w:after="0" w:line="300" w:lineRule="auto"/>` +
    (look.right ? `<w:ind w:left="${RIGHT}"/>` : '') +
    (look.justified ? '<w:jc w:val="both"/>' : '')
  const runs = text
    .split('\n')
    .map((line, index) => `${index ? '<w:br/>' : ''}<w:t xml:space="preserve">${safe(line)}</w:t>`)
    .join('')
  return `<w:p><w:pPr>${place}</w:pPr><w:r>${look.bold ? '<w:rPr><w:b/></w:rPr>' : ''}${runs}</w:r></w:p>`
}

/** The paragraph that holds the picture of the signature. */
function pictureParagraph(shape: number): string {
  const size = `cx="${SIGNATURE_WIDTH}" cy="${Math.round(SIGNATURE_WIDTH * Math.min(1, Math.max(0.05, shape)))}"`
  return (
    `<w:p><w:pPr><w:spacing w:before="120" w:after="0"/><w:ind w:left="${RIGHT}"/></w:pPr><w:r><w:drawing>` +
    `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ${size}/><wp:docPr id="1" name="Firma"/>` +
    `<a:graphic xmlns:a="${DRAWING}/main"><a:graphicData uri="${DRAWING}/picture"><pic:pic xmlns:pic="${DRAWING}/picture">` +
    '<pic:nvPicPr><pic:cNvPr id="1" name="Firma"/><pic:cNvPicPr/></pic:nvPicPr>' +
    '<pic:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  )
}

/** The links of a part to others. @param links kind and target of each */
const links = (...all: [string, string][]): string =>
  `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all
    .map(([kind, target], index) => `<Relationship Id="rId${index + 1}" Type="${OFFICE}/${kind}" Target="${target}"/>`)
    .join('')}</Relationships>`

/** Decodes the base64 of a data URL. */
const bytesOf = (dataUrl: string): Uint8Array =>
  Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (char) => char.charCodeAt(0))

/**
 * The bytes of a .docx with the letter.
 *
 * @param letter - the letter
 * @param word - «Oggetto» in the language of the screen
 * @param signature - the picture of the signature, when it goes under the closing
 * @returns the file
 */
export function letterDocx(letter: Letter, word: string, signature?: Picture): Uint8Array {
  const when = placeAndDate(letter)
  const body = [
    letter.sender.trim() && paragraph(letter.sender.trim()),
    letter.recipient.trim() && paragraph(letter.recipient.trim(), { above: 720, right: true }),
    when && paragraph(when, { above: 600 }),
    letter.subject && paragraph(subjectLine(letter, word), { above: 480, bold: true }),
    ...letter.body
      .trim()
      .split(/\n\s*\n/)
      .map((text, index) => paragraph(text.trim(), { above: index ? 160 : 360, justified: true })),
    letter.closing && paragraph(letter.closing, { above: 480, right: true }),
    signature && pictureParagraph(signature.shape),
    signerOf(letter) && paragraph(signerOf(letter), { above: signature ? 40 : 720, right: true })
  ].filter(Boolean)
  const names =
    `xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${OFFICE}" ` +
    `xmlns:wp="${DRAWING}/wordprocessingDrawing"`
  // A4, with margins of 2.5 and 2.2 centimetres.
  const sheet =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1247" w:bottom="1417" w:left="1247" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>'
  const types =
    `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
    ['document.main', 'styles']
      .map(
        (kind) =>
          `<Override PartName="/word/${kind.split('.')[0]}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml"/>`
      )
      .join('') +
    '</Types>'
  const font = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'
  const styles = `${HEAD}<w:styles ${names}><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="23"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`
  return zipOf([
    ['[Content_Types].xml', types],
    ['_rels/.rels', links(['officeDocument', 'word/document.xml'])],
    [
      'word/_rels/document.xml.rels',
      links(['styles', 'styles.xml'], ...(signature ? [['image', 'media/image1.png'] as [string, string]] : []))
    ],
    ['word/styles.xml', styles],
    ['word/document.xml', `${HEAD}<w:document ${names}><w:body>${body.join('')}${sheet}</w:body></w:document>`],
    ...(signature ? [['word/media/image1.png', bytesOf(signature.src)] as [string, Uint8Array]] : [])
  ])
}
