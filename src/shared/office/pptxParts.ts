/**
 * The fixed parts of a .pptx: the theme, the one master and the one layout every slide uses. White background, dark
 * text, 16:9. Logic only.
 */

export const SLIDE_WIDTH = 12192000
export const SLIDE_HEIGHT = 6858000

export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006'
export const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
/** The namespaces of every PresentationML part. */
export const NS = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`
const TYPE = 'application/vnd.openxmlformats-officedocument'

/**
 * A relationships part.
 *
 * @param links - the kind and the target of each, numbered rId1, rId2…
 * @returns the XML
 */
export const relationships = (links: [string, string][]): string =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${links
    .map(([kind, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${kind}" Target="${target}"/>`)
    .join('')}</Relationships>`

/** The list of what each file of the zip is. @param slides how many slides */
export function contentTypes(slides: number): string {
  const part = (name: string, type: string) =>
    `<Override PartName="/ppt/${name}.xml" ContentType="${TYPE}.${type}+xml"/>`
  return `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${part('presentation', 'presentationml.presentation.main')}${part('theme/theme1', 'theme')}${part('slideMasters/slideMaster1', 'presentationml.slideMaster')}${part('slideLayouts/slideLayout1', 'presentationml.slideLayout')}${Array.from({ length: slides }, (_, i) => part(`slides/slide${i + 1}`, 'presentationml.slide')).join('')}</Types>`
}

/** A box of a slide: left, top, width and height in EMU. */
export type Box = [number, number, number, number]

/**
 * A text box that fills a placeholder of the layout. ! Its shape (`prstGeom`) is written even if it is only a rectangle:
 * without it Keynote drops the box, and every slide opened empty (22/12/2026). Quick Look showed it all the same.
 *
 * @param id - its number on the slide, from 2
 * @param placeholder - the attributes of `p:ph`, such as `type="title"`
 * @param content - where it goes, and its paragraphs already written as XML
 * @returns the shape
 */
export const shape = (
  id: number,
  placeholder: string,
  content: { box: Box; text: string; anchor?: 'b' | 't' }
): string => {
  const [x, y, width, height] = content.box
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph ${placeholder}/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="${content.anchor ?? 't'}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${content.text}</p:txBody></p:sp>`
}

/** The empty group every list of shapes starts with. */
export const TREE_HEAD = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'

/** The two places a slide has, for the master and the layout. */
const PLACES =
  shape(2, 'type="title"', { box: [838200, 457200, 10515600, 1143000], text: '<a:p><a:endParaRPr/></a:p>' }) +
  shape(3, 'type="body" idx="1"', { box: [838200, 1825625, 10515600, 4351338], text: '<a:p><a:endParaRPr/></a:p>' })

/** One level of the text styles of the master. */
const level = (size: number, font: 'mj' | 'mn') =>
  `<a:lvl1pPr><a:defRPr sz="${size}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+${font}-lt"/></a:defRPr></a:lvl1pPr>`

export const MASTER = `${HEAD}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${TREE_HEAD}${PLACES}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle>${level(3600, 'mj')}</p:titleStyle><p:bodyStyle>${level(2400, 'mn')}</p:bodyStyle><p:otherStyle>${level(1800, 'mn')}</p:otherStyle></p:txStyles></p:sldMaster>`

export const LAYOUT = `${HEAD}<p:sldLayout ${NS} type="obj" preserve="1"><p:cSld name="Fioca"><p:spTree>${TREE_HEAD}${PLACES}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`

const color = (name: string, value: string) => `<a:${name}><a:srgbClr val="${value}"/></a:${name}>`
const font = (name: string) =>
  `<a:${name}><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:${name}>`
const FILL = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
const LINE = `<a:ln w="9525">${FILL}</a:ln>`
const EFFECT = '<a:effectStyle><a:effectLst/></a:effectStyle>'

export const THEME = `${HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Fioca"><a:themeElements><a:clrScheme name="Fioca">${[
  ['dk1', '1F1F1F'],
  ['lt1', 'FFFFFF'],
  ['dk2', '1F1F1F'],
  ['lt2', 'F2F2F2'],
  ['accent1', 'B7791F'],
  ['accent2', '2F6F8F'],
  ['accent3', '5B8C5A'],
  ['accent4', '8C5A7D'],
  ['accent5', 'A8503C'],
  ['accent6', '6B6B6B'],
  ['hlink', '1D5FA8'],
  ['folHlink', '6B3FA0']
]
  .map(([name, value]) => color(name, value))
  .join(
    ''
  )}</a:clrScheme><a:fontScheme name="Fioca">${font('majorFont')}${font('minorFont')}</a:fontScheme><a:fmtScheme name="Fioca"><a:fillStyleLst>${FILL.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${LINE.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${EFFECT.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${FILL.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
