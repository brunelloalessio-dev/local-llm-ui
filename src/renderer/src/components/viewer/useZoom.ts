import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { FITTED, panBy, zoomAt } from '../../../../shared/zoom'

/** How much one tick of the wheel or of the trackpad pinch zooms. */
const WHEEL_STEP = 0.01

/** Whether a pointer is on a word of a PDF page, which is selected rather than dragged, or on one of its marks. */
const onWord = (target: EventTarget): boolean =>
  target instanceof Element && target.closest('.pdf-words span, .page-marks button') !== null

/**
 * Pinch, drag, wheel and double click on a stage. A trackpad pinch arrives as a wheel with Ctrl.
 *
 * @returns the zoom, `zoomBy` for the buttons, and what goes on the stage element
 */
export function useZoom() {
  const [zoom, setZoom] = useState(FITTED)
  const stage = useRef<HTMLDivElement>(null)
  /** The fingers down, by pointer id. */
  const fingers = useRef(new Map<number, { x: number; y: number }>())

  /** A point of the window, measured from the centre of the stage. */
  function fromCentre(x: number, y: number) {
    const box = stage.current?.getBoundingClientRect()
    return box ? { x: x - box.left - box.width / 2, y: y - box.top - box.height / 2 } : { x: 0, y: 0 }
  }

  /** Drags by so many pixels, if zoomed. */
  function drag(x: number, y: number) {
    const size = { width: stage.current?.clientWidth ?? 0, height: stage.current?.clientHeight ?? 0 }
    setZoom((current) => panBy(current, { x, y }, size))
  }

  useEffect(() => {
    const element = stage.current
    if (!element) return
    /** ! Not passive: the page behind must not zoom or scroll. */
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      if (!event.ctrlKey) return drag(-event.deltaX, -event.deltaY)
      const at = fromCentre(event.clientX, event.clientY)
      setZoom((current) => zoomAt(current, Math.exp(-event.deltaY * WHEEL_STEP), at))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
    // The helpers read only refs and the setter: once is enough.
  }, [])

  /** One finger drags; two pinch around their middle. */
  function onPointerMove(event: ReactPointerEvent) {
    const before = fingers.current.get(event.pointerId)
    if (!before) return
    const now = { x: event.clientX, y: event.clientY }
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1]
    fingers.current.set(event.pointerId, now)
    if (!other) return drag(now.x - before.x, now.y - before.y)
    const factor =
      Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(before.x - other.x, before.y - other.y) || 1)
    const at = fromCentre((now.x + other.x) / 2, (now.y + other.y) / 2)
    setZoom((current) => zoomAt(current, factor, at))
  }

  /** Forgets a finger that left. */
  const lift = (event: ReactPointerEvent) => void fingers.current.delete(event.pointerId)

  return {
    zoom,
    zoomBy: (factor: number) => setZoom((current) => zoomAt(current, factor, { x: 0, y: 0 })),
    reset: () => setZoom(FITTED),
    handlers: {
      ref: stage,
      onPointerDown: (event: ReactPointerEvent) => {
        // A drag that starts on a word selects it instead of moving the page.
        if (onWord(event.target)) return
        event.currentTarget.setPointerCapture(event.pointerId)
        fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      },
      onPointerMove,
      onPointerUp: lift,
      onPointerCancel: lift,
      onDoubleClick: (event: { clientX: number; clientY: number; target: EventTarget }) => {
        if (onWord(event.target)) return
        const at = fromCentre(event.clientX, event.clientY)
        setZoom((current) => (current.scale > 1 ? FITTED : zoomAt(current, 2.5, at)))
      }
    }
  }
}
