import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { useLanguage } from '../../language'
import { usePdfCardState } from '../chat/usePdfCard'
import type { PlacedSignature } from './usePdfStamps'

/** How far an arrow key moves the signature, and a plus or minus stretches it, in parts of the page. */
const STEP = 0.01

/** A drag under way: where it began, where the signature was, and whether it is being stretched. */
type Drag = { x: number; y: number; at: PlacedSignature; stretch: boolean }

/**
 * The signature on the big page: dragged where it goes, stretched from its corner, or moved with the keyboard.
 *
 * @param props.place the page of the card it is on
 * @returns the signature, or nothing when it is not on this page
 */
export function SignatureBox({ place }: { place: number }) {
  const words = useLanguage().testi.pdf.sign
  const { stamps } = usePdfCardState()
  const drag = useRef<Drag | null>(null)
  const at = stamps.places[place]
  if (!at || !stamps.picture) return null

  /** Moves or stretches by some parts of the page. */
  const change = (from: PlacedSignature, by: { x?: number; y?: number; width?: number }) =>
    stamps.put(place, from.page, {
      x: from.x + (by.x ?? 0),
      y: from.y + (by.y ?? 0),
      width: from.width + (by.width ?? 0)
    })

  /** Starts a drag from the signature or from its corner. */
  const start = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const stretch = (event.target as HTMLElement).dataset.stretch !== undefined
    drag.current = { x: event.clientX, y: event.clientY, at, stretch }
  }

  /** Follows the pointer. */
  const move = (event: PointerEvent<HTMLElement>) => {
    const page = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!drag.current || !page) return
    const x = (event.clientX - drag.current.x) / page.width
    const y = (event.clientY - drag.current.y) / page.height
    change(drag.current.at, drag.current.stretch ? { width: x } : { x, y })
  }

  /** Arrows move it, plus and minus change its size. */
  const press = (event: KeyboardEvent) => {
    const by = {
      ArrowLeft: { x: -STEP },
      ArrowRight: { x: STEP },
      ArrowUp: { y: -STEP },
      ArrowDown: { y: STEP },
      '+': { width: STEP },
      '-': { width: -STEP }
    }[event.key]
    if (!by) return
    event.preventDefault()
    change(at, by)
  }

  return (
    <button
      type="button"
      aria-label={words.box}
      className="absolute cursor-grab touch-none border border-dashed border-accent active:cursor-grabbing"
      style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%`, width: `${at.width * 100}%` }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={press}
    >
      <img src={stamps.picture.src} alt="" draggable={false} className="pointer-events-none block w-full" />
      <span
        data-stretch=""
        title={words.resize}
        className="absolute -bottom-2.5 -right-2.5 size-5 cursor-nwse-resize rounded-full border-2 border-surface bg-accent"
      />
    </button>
  )
}
