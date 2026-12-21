// From a drawing or a photo to the picture of a signature: dark ink on nothing, cut at its edges.
import { inkFromPhoto } from '../../../../shared/inkFromPhoto'
import { SIGNATURE_SIDE } from '../../../../shared/limits'
import { smoothPath } from '../../../../shared/pdfStamps'

/** A signature: a PNG as a data URL, and its height for every unit of width. */
export type SignaturePicture = { src: string; shape: number }

/** A line of the drawing, point by point, in pixels of the pad. */
export type Stroke = [x: number, y: number][]

/** Blue-black, as a pen on paper: in a file it must look the same in every theme. */
export const INK = 'rgb(22 32 70)'
export const PEN = 3
/** How much sharper than the screen a drawing is saved. */
const SHARPER = 3

/**
 * The picture behind a data URL.
 *
 * @param src - the PNG
 * @returns it with its shape
 * @throws when it cannot be read
 */
export async function pictureOf(src: string): Promise<SignaturePicture> {
  const image = new Image()
  image.src = src
  await image.decode()
  return { src, shape: image.naturalHeight / image.naturalWidth }
}

/** A canvas of a size with its context. @throws when the browser gives none */
function canvasOf(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  return { canvas, context }
}

/**
 * Turns the lines drawn on the pad into a picture.
 *
 * @param strokes - the lines; at least one point in all
 * @returns the picture, cut around the ink
 */
export function pictureOfStrokes(strokes: Stroke[]): SignaturePicture {
  const points = strokes.flat()
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  const edge = PEN
  const [left, top] = [Math.min(...xs) - edge, Math.min(...ys) - edge]
  const [width, height] = [Math.max(...xs) + edge - left, Math.max(...ys) + edge - top]
  const scale = Math.min(SHARPER, SIGNATURE_SIDE / Math.max(width, height))
  const { canvas, context } = canvasOf(width * scale, height * scale)
  context.scale(scale, scale)
  context.translate(-left, -top)
  context.strokeStyle = INK
  context.lineWidth = PEN
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const stroke of strokes) context.stroke(new Path2D(smoothPath(stroke)))
  return { src: canvas.toDataURL('image/png'), shape: canvas.height / canvas.width }
}

/**
 * Takes the signature out of a photo of paper.
 *
 * @param file - the photo
 * @returns the picture, or null when no ink is found
 * @throws when the file is not a photo that can be read
 */
export async function pictureOfPhoto(file: File): Promise<SignaturePicture | null> {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, SIGNATURE_SIDE / Math.max(bitmap.width, bitmap.height))
    const { canvas, context } = canvasOf(bitmap.width * scale, bitmap.height * scale)
    // ! A picture with nothing behind it reads as black there: it is put on white paper first.
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    const ink = inkFromPhoto(data, canvas.width, canvas.height)
    if (!ink) return null
    const cut = canvasOf(ink.width, ink.height)
    cut.context.putImageData(new ImageData(ink.pixels, ink.width, ink.height), 0, 0)
    return { src: cut.canvas.toDataURL('image/png'), shape: ink.height / ink.width }
  } finally {
    bitmap.close()
  }
}
