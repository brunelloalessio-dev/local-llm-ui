import { useMessageBox } from '../chat/conversation'
import { BIT_H, BIT_W, runsOf } from './bitSprite'
import { useBit } from './useBit'

/** Screen pixels for one pixel of the drawing. */
const CELL = 5

/**
 * Bit, the pixel ghost with headphones and game pad that greets a new coding chat. It follows the
 * pointer (or the finger), blushes when touched, gets scared by a fast pointer, plays while
 * something is written, sleeps when nothing happens, spins when clicked; still with «Less motion».
 * No props: it reads the message box to know when something is being written.
 *
 * @returns the drawing
 */
export function Bit() {
  const { draft } = useMessageBox()
  const { grid, opacity, box, onPoke } = useBit(draft)
  return (
    <svg
      ref={box}
      viewBox={`0 0 ${BIT_W} ${BIT_H}`}
      width={BIT_W * CELL}
      height={BIT_H * CELL}
      shapeRendering="crispEdges"
      aria-hidden="true"
      onPointerDown={onPoke}
      className="bit"
      style={{ opacity }}
    >
      {runsOf(grid).map((run) => (
        <rect key={`${run.x}-${run.y}`} x={run.x} y={run.y} width={run.w} height={1} className={`c-${run.c}`} />
      ))}
    </svg>
  )
}
