/**
 * What is drawn on top of the pages of a PDF card: a signature and the page numbers. Logic only: the drawing is done
 * by `main/pdfWork.ts`.
 *
 * ! The picture of a signature travels only with the click that saves. It is never written in the chat.
 */
import { PDF_CARD_PAGES_MAX, SIGNATURE_IMAGE_MAX, SIGNATURE_WIDTH_MIN } from './limits'
import type { PdfTurn } from './pdfCard'
import { isObject, isText } from './validate'

/**
 * Where a signature goes: which page of the card, from 0, and its left, top and width as parts of the page (0 to 1),
 * measured on the page as it is seen, already turned. The height follows the picture.
 */
export type SignaturePlace = { place: number; x: number; y: number; width: number }

/** The signature: a PNG as a data URL, and every place it is drawn at. */
export type PdfSignature = { image: string; places: SignaturePlace[] }

/** Where the page number is written, always at the bottom. */
export const NUMBER_SPOTS = ['center', 'right'] as const
export type NumberSpot = (typeof NUMBER_SPOTS)[number]

/** Everything drawn on the pages. */
export type PdfStamps = { signature?: PdfSignature; numbers?: NumberSpot }

/** Whether a value is a number between 0 and 1. */
const isPart = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1

/** One place sent by the page, or null when it is not on one of the pages. */
function placeFrom(value: unknown, pages: number): SignaturePlace | null {
  if (!isObject(value)) return null
  const { place, x, y, width } = value
  const known = Number.isInteger(place) && Number(place) >= 0 && Number(place) < pages
  return known && isPart(x) && isPart(y) && isPart(width) && width > 0 ? { place: Number(place), x, y, width } : null
}

/**
 * Reads what to draw, sent by the page and not trusted.
 *
 * @param edit - what the card sent with the click
 * @param pages - how many pages the result has
 * @returns what to draw, or null when something is wrong
 */
export function stampsFrom(edit: unknown, pages: number): PdfStamps | null {
  if (!isObject(edit)) return null
  const stamps: PdfStamps = {}
  if (edit.numbers !== undefined) {
    const spot = NUMBER_SPOTS.find((known) => known === edit.numbers)
    if (!spot) return null
    stamps.numbers = spot
  }
  if (edit.signature !== undefined) {
    if (!isObject(edit.signature)) return null
    const { image, places } = edit.signature
    if (!isSignatureImage(image) || !Array.isArray(places) || places.length > PDF_CARD_PAGES_MAX) return null
    const good = places.map((place) => placeFrom(place, pages))
    if (good.includes(null)) return null
    if (good.length) stamps.signature = { image, places: good as SignaturePlace[] }
  }
  return stamps
}

/** Whether a value is the picture of a signature: a PNG of a sane size. */
export const isSignatureImage = (value: unknown): value is string =>
  isText(value) && value.length <= SIGNATURE_IMAGE_MAX && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(value)

/** The box of a page in the file: where it starts and how big it is, before it is turned. */
export type PageBox = { x: number; y: number; width: number; height: number }

/** The size of a page as it is seen: a page on its side swaps its sides. */
export const seenSize = (box: PageBox, angle: PdfTurn): { width: number; height: number } =>
  angle % 180 ? { width: box.height, height: box.width } : { width: box.width, height: box.height }

/**
 * From a point of the page as it is seen to the same point in the file.
 *
 * @param box - the box of the page in the file
 * @param angle - how far the page is turned to the right
 * @param point - the point, from the top left corner as seen
 * @returns the point in the coordinates of the file, which start at the bottom left of the page not turned
 */
export function pointInFile(box: PageBox, angle: PdfTurn, point: { x: number; y: number }): { x: number; y: number } {
  const { x, y } = point
  const inside = {
    0: { x, y: box.height - y },
    90: { x: y, y: x },
    180: { x: box.width - x, y },
    270: { x: box.width - y, y: box.height - x }
  }[angle]
  return { x: box.x + inside.x, y: box.y + inside.y }
}

/**
 * Keeps a signature on the page while it is dragged or stretched.
 *
 * @param at - where it would go
 * @param tall - its height for every unit of width, both as parts of the page
 * @returns the nearest place where all of it can be seen
 */
export function keptInside(at: Omit<SignaturePlace, 'place'>, tall: number): Omit<SignaturePlace, 'place'> {
  const width = Math.min(Math.max(at.width, SIGNATURE_WIDTH_MIN), 1, 1 / tall)
  const within = (value: number, size: number) => Math.min(Math.max(value, 0), 1 - size)
  return { x: within(at.x, width), y: within(at.y, width * tall), width }
}

/**
 * A line drawn by hand as a smooth path: it passes through the middle of every pair of points.
 *
 * @param points - the points, in order
 * @returns the path, in the words of SVG; empty with no points
 */
export function smoothPath(points: [x: number, y: number][]): string {
  if (!points.length) return ''
  const [first, last] = [points[0], points[points.length - 1]]
  // ! A line of no length draws nothing: the dot of an «i» is a tiny line with round ends.
  if (points.length === 1) return `M${first[0]} ${first[1]}L${first[0] + 0.01} ${first[1]}`
  const curves = points.slice(1, -1).map(([x, y], index) => {
    const next = points[index + 2]
    return `Q${x} ${y} ${(x + next[0]) / 2} ${(y + next[1]) / 2}`
  })
  return `M${first[0]} ${first[1]}${curves.join('')}L${last[0]} ${last[1]}`
}

/** A sheet of A4 paper, in points, and the white edge left around a photo that becomes a page. */
const A4 = { short: 595.28, long: 841.89 }
const PHOTO_EDGE = 24

/**
 * How a photo sits on its page: a sheet of A4 on the side of the photo, with the whole photo in the middle.
 *
 * @param width - of the photo
 * @param height - of the photo
 * @returns the page, and the box of the photo on it, the same from the top and from the bottom
 */
export function photoOnPage(width: number, height: number): { page: { width: number; height: number }; box: PageBox } {
  const page = width > height ? { width: A4.long, height: A4.short } : { width: A4.short, height: A4.long }
  const scale = Math.min((page.width - PHOTO_EDGE * 2) / width, (page.height - PHOTO_EDGE * 2) / height)
  const size = { width: width * scale, height: height * scale }
  return { page, box: { x: (page.width - size.width) / 2, y: (page.height - size.height) / 2, ...size } }
}
