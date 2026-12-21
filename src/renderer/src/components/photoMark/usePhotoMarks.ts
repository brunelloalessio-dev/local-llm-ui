// The marks being drawn on a photo, and the photo with them in it.
import { useState, type PointerEvent } from 'react'
import { bigEnough, markPath, markWidth, type MarkTool, type PhotoMark } from '../../../../shared/photoMarks'

/** Red with a white edge: seen on any photo, by a person and by the model. */
export const MARK_INK = 'rgb(226 32 38)'
export const MARK_EDGE = 'white'

/** The size of a photo, in its own pixels. */
export type PhotoSize = { width: number; height: number }

/**
 * Draws marks on a photo.
 *
 * @param size - the photo's own size, null until it is read
 * @returns the marks, the tool in hand, the handlers of the drawing, and what takes back or forgets a mark
 */
export function usePhotoMarks(size: PhotoSize | null) {
  const [marks, setMarks] = useState<PhotoMark[]>([])
  // The one under the finger, not kept yet.
  const [drawing, setDrawing] = useState<PhotoMark | null>(null)
  const [tool, setTool] = useState<MarkTool>('circle')
  const side = size ? Math.max(size.width, size.height) : 0

  /** Where the pointer is, in pixels of the photo, never outside it. */
  const pointOf = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const within = (part: number, whole: number) => Math.min(Math.max(part, 0), 1) * whole
    return {
      x: within((event.clientX - box.left) / box.width, size?.width ?? 0),
      y: within((event.clientY - box.top) / box.height, size?.height ?? 0)
    }
  }

  return {
    marks: drawing ? [...marks, drawing] : marks,
    width: markWidth(side),
    tool,
    setTool,
    canUndo: marks.length > 0,
    undo: () => setMarks((all) => all.slice(0, -1)),
    handlers: {
      onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
        // ! A second finger while the first draws is not another mark.
        if (event.button !== 0 || !event.isPrimary) return
        event.currentTarget.setPointerCapture(event.pointerId)
        const at = pointOf(event)
        setDrawing({ tool, from: at, to: at })
      },
      onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
        if (!event.isPrimary) return
        const to = pointOf(event)
        setDrawing((now) => now && { ...now, to })
      },
      onPointerUp: (event: PointerEvent<SVGSVGElement>) => {
        if (!drawing || !event.isPrimary) return
        const mark = { ...drawing, to: pointOf(event) }
        if (bigEnough(mark, side)) setMarks((all) => [...all, mark])
        setDrawing(null)
      },
      onPointerCancel: () => setDrawing(null)
    }
  }
}

/**
 * The photo with the marks in it. ! It is a new picture: what a cover hides is no longer anywhere in it.
 *
 * @param src - the photo, as a data URL
 * @param marks - what to draw
 * @returns the new photo, as a JPEG data URL
 * @throws when the photo cannot be read
 */
export async function markedPhoto(src: string, marks: PhotoMark[]): Promise<string> {
  const image = new Image()
  image.src = src
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('no canvas')
  context.drawImage(image, 0, 0)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  const width = markWidth(Math.max(canvas.width, canvas.height))
  for (const mark of marks) {
    const path = new Path2D(markPath(mark, width))
    if (mark.tool === 'cover') {
      context.fillStyle = 'black'
      context.fill(path)
      continue
    }
    for (const [ink, thick] of [
      [MARK_EDGE, width * 2],
      [MARK_INK, width]
    ] as const) {
      context.strokeStyle = ink
      context.lineWidth = thick
      context.stroke(path)
    }
  }
  return canvas.toDataURL('image/jpeg', 0.9)
}
