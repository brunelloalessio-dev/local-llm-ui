/**
 * The marks drawn on a photo before it is sent: a circle, an arrow, or a cover over something private. Logic only:
 * the same paths are shown on screen and drawn into the photo.
 */

export const MARK_TOOLS = ['circle', 'arrow', 'cover'] as const
export type MarkTool = (typeof MARK_TOOLS)[number]

/** A mark, from where the finger went down to where it was lifted, in pixels of the photo. */
export type PhotoMark = { tool: MarkTool; from: { x: number; y: number }; to: { x: number; y: number } }

/** A number short enough for a path. */
const short = (value: number): number => Math.round(value * 10) / 10

/**
 * How thick the lines are on a photo.
 *
 * @param side - the longest side of the photo, in pixels
 * @returns the thickness, in pixels
 */
export const markWidth = (side: number): number => Math.max(3, Math.round(side / 160))

/**
 * Whether a mark can be seen: a tap that did not move is a mistake.
 *
 * @param mark - the mark
 * @param side - the longest side of the photo
 * @returns true when it is worth keeping
 */
export function bigEnough(mark: PhotoMark, side: number): boolean {
  const [wide, tall] = [Math.abs(mark.to.x - mark.from.x), Math.abs(mark.to.y - mark.from.y)]
  const least = side / 100
  return mark.tool === 'arrow' ? Math.hypot(wide, tall) >= least * 2 : wide >= least && tall >= least
}

/**
 * The line of a mark, in the words of SVG.
 *
 * @param mark - the mark
 * @param width - how thick it is drawn
 * @returns the path; a cover is to be filled, the others only traced
 */
export function markPath(mark: PhotoMark, width: number): string {
  const { from, to } = mark
  const [left, right] = [Math.min(from.x, to.x), Math.max(from.x, to.x)].map(short)
  const [top, bottom] = [Math.min(from.y, to.y), Math.max(from.y, to.y)].map(short)
  if (mark.tool === 'cover') return `M${left} ${top}H${right}V${bottom}H${left}Z`
  if (mark.tool === 'circle') {
    const [middle, wide, tall] = [short((top + bottom) / 2), short((right - left) / 2), short((bottom - top) / 2)]
    const half = `A${wide} ${tall} 0 1 0`
    return `M${left} ${middle}${half} ${right} ${middle}${half} ${left} ${middle}Z`
  }
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const head = Math.min(width * 6, Math.hypot(to.x - from.x, to.y - from.y) / 2)
  /** One side of the head. */
  const side = (turn: number) =>
    `${short(to.x - head * Math.cos(angle + turn))} ${short(to.y - head * Math.sin(angle + turn))}`
  const point = `${short(to.x)} ${short(to.y)}`
  return `M${short(from.x)} ${short(from.y)}L${point}M${side(-0.5)}L${point}L${side(0.5)}`
}
