// The signature while it is being made: the lines drawn so far, or the ink found in a photo.
import { useRef, useState, type PointerEvent } from 'react'
import { pictureOfPhoto, pictureOfStrokes, type SignaturePicture, type Stroke } from './signatureImage'

/** The points of a movement on the sheet; a fast hand sends more than one at a time. */
function pointsOf(event: PointerEvent<SVGSVGElement>): Stroke {
  const box = event.currentTarget.getBoundingClientRect()
  const moves = event.nativeEvent.getCoalescedEvents?.() ?? []
  return (moves.length ? moves : [event.nativeEvent]).map((move) => [move.clientX - box.left, move.clientY - box.top])
}

/**
 * Draws a signature, or reads it from a photo: one takes the place of the other.
 *
 * @returns what is on the sheet, the handlers that draw on it, and what reads a photo or starts again
 */
export function useSignatureDrawing() {
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [photo, setPhoto] = useState<SignaturePicture | null>(null)
  const [noInk, setNoInk] = useState(false)
  const down = useRef(false)
  const lift = () => {
    down.current = false
  }

  return {
    strokes,
    photo,
    noInk,
    empty: !strokes.length && !photo,
    /** The signature as a picture. ! Only when the sheet is not empty. */
    picture: (): SignaturePicture => photo ?? pictureOfStrokes(strokes),
    /** Starts again with an empty sheet. */
    clear: () => {
      setStrokes([])
      setPhoto(null)
    },
    /** Takes the signature from a photo. @param file - what the person chose */
    read: async (file: File | undefined) => {
      if (!file) return
      const found = await pictureOfPhoto(file).catch(() => null)
      setNoInk(!found)
      if (!found) return
      setStrokes([])
      setPhoto(found)
    },
    handlers: {
      onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        down.current = true
        const points = pointsOf(event)
        setPhoto(null)
        setStrokes((all) => [...all, points])
      },
      onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
        if (!down.current) return
        const points = pointsOf(event)
        setStrokes((all) => [...all.slice(0, -1), [...(all.at(-1) ?? []), ...points]])
      },
      onPointerUp: lift,
      onPointerCancel: lift
    }
  }
}
