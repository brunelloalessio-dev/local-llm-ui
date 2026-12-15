import { useInsertionEffect, useRef, type RefObject } from 'react'

/**
 * Keeps the newest value of something in a ref, for listeners and timers that are set up once and must
 * not start again when the value changes. The ref is updated after the screen is drawn, never while
 * drawing: read it only in handlers and effects.
 *
 * @param value the value of this render
 * @returns a ref that always holds the value of the last finished render
 * @example
 * const close = useLatest(onClose)
 * useEffect(() => listen(() => close.current()), [])
 */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  // * The insertion effect runs before every layout effect and every other effect, even the children's:
  // * whatever they call already sees the new value, as when the ref was written while drawing.
  useInsertionEffect(() => {
    ref.current = value
  })
  return ref
}
