/**
 * Writes a PowerPoint file (.pptx) from a presentation: one slide each, the first as the cover. Logic only, with no
 * library: the zip is Fioca's own.
 */
import type { Deck, Slide } from '../slides'
import {
  contentTypes,
  HEAD,
  LAYOUT,
  MASTER,
  NS,
  relationships,
  shape,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
  THEME,
  TREE_HEAD
} from './pptxParts'
import { xml } from './workbook'
import { zipOf } from './zipWrite'

/** A paragraph of plain text. `look` is what goes in `a:pPr`, `size` is in hundredths of a point. */
const paragraph = (text: string, look: { pPr: string; size: number; bold?: boolean }): string =>
  `<a:p>${look.pPr}<a:r><a:rPr sz="${look.size}"${look.bold ? ' b="1"' : ''} dirty="0"/><a:t>${xml(text)}</a:t></a:r></a:p>`

/**
 * The size of the points: the largest at which they fit under the title, as not every program shrinks text by itself.
 *
 * @param points - the text of each
 * @returns hundredths of a point
 */
function pointSize(points: string[]): number {
  const size = [24, 20, 18, 16, 14, 12].find((size_) => {
    // The box is about 790 points wide and 360 high; a letter is about half as wide as the size.
    const perLine = 790 / (size_ * 0.5)
    const lines = points.reduce((sum, point) => sum + Math.ceil(point.length / perLine), 0)
    return lines * size_ * 1.2 + points.length * 6 <= 360
  })
  return (size ?? 10) * 100
}

/** A slide: the cover has a large title in the middle and its points under it, without bullets. */
function slideXml(slide: Slide, cover: boolean): string {
  const points = slide.points.map((point) => point.trim()).filter(Boolean)
  const size = cover ? Math.min(pointSize(points), 2000) : pointSize(points)
  const bullet =
    '<a:pPr marL="342900" indent="-342900"><a:spcBef><a:spcPts val="600"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>'
  const centred = '<a:pPr algn="ctr"><a:buNone/></a:pPr>'
  const title = paragraph(slide.title, { pPr: cover ? centred : '', size: cover ? 4400 : 3200, bold: true })
  const body = points.map((text) => paragraph(text, { pPr: cover ? centred : bullet, size })).join('')
  const shapes =
    shape(2, 'type="title"', {
      box: cover ? [838200, 1143000, 10515600, 2286000] : [838200, 457200, 10515600, 1143000],
      text: title,
      anchor: 'b'
    }) +
    (body
      ? shape(3, 'type="body" idx="1"', {
          box: cover ? [1524000, 3657600, 9144000, 2286000] : [838200, 1825625, 10515600, 4572000],
          text: body
        })
      : '')
  return `${HEAD}<p:sld ${NS}><p:cSld><p:spTree>${TREE_HEAD}${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
}

/**
 * The bytes of a .pptx.
 *
 * @param deck - the presentation; a first slide without a title takes the title of the presentation
 * @returns the file
 */
export function slidesFile(deck: Deck): Uint8Array {
  const slides = deck.slides.map((slide, i) => (i ? slide : { ...slide, title: slide.title || deck.title }))
  const ids = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')
  return zipOf([
    ['[Content_Types].xml', contentTypes(slides.length)],
    ['_rels/.rels', relationships([['officeDocument', 'ppt/presentation.xml']])],
    [
      'ppt/presentation.xml',
      `${HEAD}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${ids}</p:sldIdLst><p:sldSz cx="${SLIDE_WIDTH}" cy="${SLIDE_HEIGHT}"/><p:notesSz cx="${SLIDE_HEIGHT}" cy="9144000"/></p:presentation>`
    ],
    [
      'ppt/_rels/presentation.xml.rels',
      relationships([
        ['slideMaster', 'slideMasters/slideMaster1.xml'],
        ['theme', 'theme/theme1.xml'],
        ...slides.map((_, i): [string, string] => ['slide', `slides/slide${i + 1}.xml`])
      ])
    ],
    ['ppt/theme/theme1.xml', THEME],
    ['ppt/slideMasters/slideMaster1.xml', MASTER],
    [
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      relationships([
        ['slideLayout', '../slideLayouts/slideLayout1.xml'],
        ['theme', '../theme/theme1.xml']
      ])
    ],
    ['ppt/slideLayouts/slideLayout1.xml', LAYOUT],
    [
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      relationships([['slideMaster', '../slideMasters/slideMaster1.xml']])
    ],
    ...slides.flatMap((slide, i): [string, string][] => [
      [`ppt/slides/slide${i + 1}.xml`, slideXml(slide, i === 0)],
      [`ppt/slides/_rels/slide${i + 1}.xml.rels`, relationships([['slideLayout', '../slideLayouts/slideLayout1.xml']])]
    ])
  ])
}
