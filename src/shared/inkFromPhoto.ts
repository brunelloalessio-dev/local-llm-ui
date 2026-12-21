/**
 * Takes a signature out of the photo of a sheet of paper: the ink stays, the paper becomes see-through.
 * Logic only, on the pixels: reading and drawing the photo is up to the caller.
 */
import { SIGNATURE_POINTS_MIN } from './limits'

/** Pixels in the order of a canvas: red, green, blue, alpha. */
export type Pixels = { pixels: Uint8ClampedArray<ArrayBuffer>; width: number; height: number }

/** How much darker than the paper around it a point starts to be ink, and is ink for sure (parts of the paper). */
const INK_FROM = 0.18
const INK_FULL = 0.4
/** Empty edge left around the ink, in pixels. */
const EDGE = 4

/**
 * How bright the paper is around each point: the mean of a wide square, so that a shadow counts as paper.
 *
 * @param light - the brightness of every point
 * @param width - points in a row
 * @param height - rows
 * @returns the brightness around every point
 */
function paperLight(light: Float32Array, width: number, height: number): Float32Array {
  const reach = Math.max(8, Math.round(Math.max(width, height) / 12))
  // Sums from the corner: any square is then four readings, however wide it is.
  const sums = new Float64Array((width + 1) * (height + 1))
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1)
      sums[(y + 1) * (width + 1) + x + 1] =
        light[y * width + x] +
        sums[y * (width + 1) + x + 1] +
        sums[(y + 1) * (width + 1) + x] -
        sums[y * (width + 1) + x]
  const around = new Float32Array(light.length)
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const [left, right] = [Math.max(0, x - reach), Math.min(width, x + reach + 1)]
      const [top, bottom] = [Math.max(0, y - reach), Math.min(height, y + reach + 1)]
      const sum =
        sums[bottom * (width + 1) + right] -
        sums[top * (width + 1) + right] -
        sums[bottom * (width + 1) + left] +
        sums[top * (width + 1) + left]
      around[y * width + x] = sum / ((right - left) * (bottom - top))
    }
  return around
}

/**
 * Keeps the ink of a photo and cuts the picture around it.
 *
 * @param pixels - the photo
 * @param width - its width
 * @param height - its height
 * @returns the ink on nothing, or null when there is none
 */
export function inkFromPhoto(pixels: Uint8ClampedArray, width: number, height: number): Pixels | null {
  const light = new Float32Array(width * height)
  for (let point = 0; point < light.length; point += 1)
    light[point] = 0.3 * pixels[point * 4] + 0.59 * pixels[point * 4 + 1] + 0.11 * pixels[point * 4 + 2]
  const paper = paperLight(light, width, height)
  const alpha = new Uint8ClampedArray(light.length)
  let [left, top, right, bottom, points] = [width, height, -1, -1, 0]
  for (let point = 0; point < light.length; point += 1) {
    const darker = 1 - light[point] / Math.max(1, paper[point])
    alpha[point] = (255 * (darker - INK_FROM)) / (INK_FULL - INK_FROM)
    if (alpha[point] < 128) continue
    const [x, y] = [point % width, Math.floor(point / width)]
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
    points += 1
  }
  if (points < SIGNATURE_POINTS_MIN) return null
  left = Math.max(0, left - EDGE)
  top = Math.max(0, top - EDGE)
  const cut = { width: Math.min(width, right + EDGE + 1) - left, height: Math.min(height, bottom + EDGE + 1) - top }
  const out = new Uint8ClampedArray(cut.width * cut.height * 4)
  for (let y = 0; y < cut.height; y += 1)
    for (let x = 0; x < cut.width; x += 1) {
      const from = (y + top) * width + x + left
      const to = (y * cut.width + x) * 4
      out.set(pixels.subarray(from * 4, from * 4 + 3), to)
      out[to + 3] = alpha[from]
    }
  return { pixels: out, ...cut }
}
