/**
 * The marks a person puts on a PDF while reading it: a sentence in colour, with a note if they like. Logic only: they
 * are written in the file by `pdfMarkWrite.ts`.
 *
 * ! A place is a part of the page as it is seen (0 to 1, from the top left), already turned: it holds at any zoom, and
 * the turn of the page is undone only when the file is written.
 */
import { PDF_MARK_LINES_MAX, PDF_MARKS_MAX, PDF_NOTE_MAX } from './limits'
import type { PdfTurn } from './pdfCard'
import { pointInFile, seenSize, type PageBox } from './pdfStamps'
import { isObject, isText } from './validate'

/** A box on the page as it is seen, as parts of its width and height. */
export type SeenBox = { x: number; y: number; width: number; height: number }

/** The colours of a mark, in the order of the buttons. */
export const MARK_COLOURS = ['yellow', 'green', 'pink'] as const
export type MarkColour = (typeof MARK_COLOURS)[number]

/** The same colours in the file, from 0 to 1. ! The ones on screen are `--mark-…` in `theme.css`. */
export const MARK_INK: Record<MarkColour, [number, number, number]> = {
  yellow: [1, 0.886, 0.369],
  green: [0.627, 0.91, 0.643],
  pink: [1, 0.706, 0.82]
}

/** One mark: the lines it covers on a page (from 1), and the note written on it. */
export type PdfMark = { page: number; colour: MarkColour; boxes: SeenBox[]; note?: string }

/** What became of «Save a copy»: the name it was saved as, or why not. Both are missing when the dialog was closed. */
export type MarkedCopy = { savedAs?: string; signed?: boolean; problem?: string }

/** The last point of a box along one side. */
const end = (box: SeenBox, from: 'x' | 'y', size: 'width' | 'height') => box[from] + box[size]

/** The smallest box around two. */
function around(one: SeenBox, other: SeenBox): SeenBox {
  const x = Math.min(one.x, other.x)
  const y = Math.min(one.y, other.y)
  return {
    x,
    y,
    width: Math.max(end(one, 'x', 'width'), end(other, 'x', 'width')) - x,
    height: Math.max(end(one, 'y', 'height'), end(other, 'y', 'height')) - y
  }
}

/**
 * Joins the pieces of a selection into one box for each line. The browser gives a box for every piece of text, often
 * twice, and a line of a PDF can be made of many.
 *
 * ! The boxes must share one unit for both sides (pixels, not parts of the page): the gap between two words is measured
 * against the height of the line. Two columns side by side stay two boxes, and words written upwards are joined upwards.
 *
 * @param boxes - the pieces, in the order of the text
 * @returns one box for each line
 */
export function joinLines(boxes: SeenBox[]): SeenBox[] {
  const real = boxes.filter((box) => box.width > 0.5 && box.height > 0.5)
  if (!real.length) return []
  const longest = real.reduce((best, box) =>
    Math.max(box.width, box.height) > Math.max(best.width, best.height) ? box : best
  )
  const upright = longest.width >= longest.height
  const [along, long, across, thick] = upright
    ? (['x', 'width', 'y', 'height'] as const)
    : (['y', 'height', 'x', 'width'] as const)
  const lines: SeenBox[] = []
  for (const box of real) {
    const index = lines.findIndex((line) => {
      const shared = Math.min(end(line, across, thick), end(box, across, thick)) - Math.max(line[across], box[across])
      const thin = Math.min(line[thick], box[thick])
      const gap = Math.max(line[along], box[along]) - Math.min(end(line, along, long), end(box, along, long))
      return shared > thin / 2 && gap < Math.max(line[thick], box[thick]) * 1.5
    })
    if (index < 0) lines.push(box)
    else lines[index] = around(lines[index], box)
  }
  return lines
}

/** Boxes in pixels of the window, as parts of the page they are on. What sticks out of the page is cut. */
export function partsOfPage(boxes: SeenBox[], page: SeenBox): SeenBox[] {
  const cut = (value: number) => Math.min(Math.max(value, 0), 1)
  return boxes
    .map((box) => {
      const [x, y] = [cut((box.x - page.x) / page.width), cut((box.y - page.y) / page.height)]
      return {
        x,
        y,
        width: cut((end(box, 'x', 'width') - page.x) / page.width) - x,
        height: cut((end(box, 'y', 'height') - page.y) / page.height) - y
      }
    })
    .filter((box) => box.width > 0 && box.height > 0)
}

/** Whether a point of the page is inside a mark. */
export const markHas = (mark: PdfMark, point: { x: number; y: number }): boolean =>
  mark.boxes.some(
    (box) =>
      point.x >= box.x && point.x <= end(box, 'x', 'width') && point.y >= box.y && point.y <= end(box, 'y', 'height')
  )

/**
 * The corners of a box in the file, as `QuadPoints` wants them: top left, top right, bottom left and bottom right of
 * the words as they are read.
 *
 * @param page - the box of the page in the file
 * @param angle - how far the page is turned
 * @param box - the box on the page as it is seen
 * @returns eight numbers
 */
export function cornersInFile(page: PageBox, angle: PdfTurn, box: SeenBox): number[] {
  const seen = seenSize(page, angle)
  const [left, right] = [box.x * seen.width, end(box, 'x', 'width') * seen.width]
  const [top, bottom] = [box.y * seen.height, end(box, 'y', 'height') * seen.height]
  return [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom]
  ].flatMap(([x, y]) => {
    const point = pointInFile(page, angle, { x, y })
    return [point.x, point.y]
  })
}

/** Whether a value is a part of the page. ! A little more than 1 is the rounding of the sums, not a mistake. */
const isPart = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1.0001

/** One box sent by the page, or null. */
function boxFrom(value: unknown): SeenBox | null {
  if (!isObject(value)) return null
  const { x, y, width, height } = value
  return isPart(x) && isPart(y) && isPart(width) && isPart(height) && width > 0 && height > 0
    ? { x, y, width, height }
    : null
}

/**
 * Reads the marks sent by the page, not trusted.
 *
 * @param value - what arrived
 * @returns the marks, or null when one of them is wrong or there is none
 */
export function marksFrom(value: unknown): PdfMark[] | null {
  if (!Array.isArray(value) || !value.length || value.length > PDF_MARKS_MAX) return null
  const marks = value.map((item): PdfMark | null => {
    if (!isObject(item) || !Array.isArray(item.boxes)) return null
    const colour = MARK_COLOURS.find((known) => known === item.colour)
    const boxes = item.boxes.slice(0, PDF_MARK_LINES_MAX).map(boxFrom)
    if (!colour || !Number.isInteger(item.page) || Number(item.page) < 1) return null
    if (!boxes.length || boxes.includes(null)) return null
    const note = isText(item.note) ? item.note.trim().slice(0, PDF_NOTE_MAX) : ''
    return { page: Number(item.page), colour, boxes: boxes as SeenBox[], ...(note && { note }) }
  })
  return marks.includes(null) ? null : (marks as PdfMark[])
}
