import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLatest } from './useLatest'

/**
 * The phone menu, which follows the finger from the left edge.
 *
 * @param pageReady True once the page is drawn: only then there is an element to listen on.
 * @param settingsRef True while something is open over the chat, when swiping is ignored.
 * @returns `menu` and `setMenu` for open or closed, `drag` how far it is open while dragging
 *   (0 to 1, otherwise null) and `shell`, the ref for the element that receives the touches.
 */
export function useSwipeMenu(pageReady: boolean, settingsRef: RefObject<boolean>) {
  const [menu, setMenu] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const shell = useRef<HTMLDivElement>(null)
  // The listeners are attached once: they read the current values from refs.
  const menuRef = useLatest(menu)
  const dragRef = useRef<number | null>(null)

  useEffect(() => {
    const el = shell.current
    if (!pageReady || !el) return
    let startX = 0
    let startY = 0
    let base = 0
    let axis: '' | 'x' | 'y' = ''
    let active = false

    /** Records how far the menu is open, for both the listeners and the drawing. */
    function setLive(value: number | null) {
      dragRef.current = value
      setDrag(value)
    }

    /** Finger down: decides whether this touch may become a swipe of the menu. */
    function down(event: TouchEvent) {
      if (window.innerWidth >= 768 || settingsRef.current) return
      if (event.touches.length !== 1) return
      const touch = event.touches[0]
      const target = event.target
      const fromEdge = touch.clientX < 28 || (target instanceof Element && !!target.closest('.menu-presa'))
      const onControl = target instanceof Element && !!target.closest('input, textarea, button, select, a')
      if (!fromEdge && onControl) return
      // ! Keeps the browser from using a swipe from the edge for itself, like «back». Needs `passive: false` below.
      // ! Not on a control: preventing `touchstart` also cancels the tap, and the menu button reaches the edge.
      if (fromEdge && !onControl && !menuRef.current) event.preventDefault()
      startX = touch.clientX
      startY = touch.clientY
      base = menuRef.current ? 1 : 0
      axis = ''
      active = true
    }

    /** Finger moving: the first 10 pixels decide whether it is a swipe or a scroll. */
    function move(event: TouchEvent) {
      if (!active || event.touches.length !== 1) return
      const touch = event.touches[0]
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (!axis) {
        if (Math.hypot(dx, dy) < 10) return
        axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y'
        if (axis === 'y' || (base === 0 && dx < 0)) {
          active = false
          return
        }
      }
      if (axis !== 'x') return
      event.preventDefault()
      setLive(Math.min(1, Math.max(0, base + dx / window.innerWidth)))
    }

    /** Finger up: the menu settles open or closed. */
    function up() {
      if (!active && dragRef.current == null) return
      active = false
      const value = dragRef.current
      if (value == null) return
      setMenu(value > 0.45)
      setLive(null)
    }

    el.addEventListener('touchstart', down, { passive: false, capture: true })
    el.addEventListener('touchmove', move, { passive: false, capture: true })
    el.addEventListener('touchend', up, { capture: true })
    el.addEventListener('touchcancel', up, { capture: true })
    return () => {
      el.removeEventListener('touchstart', down, { capture: true })
      el.removeEventListener('touchmove', move, { capture: true })
      el.removeEventListener('touchend', up, { capture: true })
      el.removeEventListener('touchcancel', up, { capture: true })
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a ref or setter handed in from outside never changes
  }, [pageReady])

  return { menu, setMenu, drag, shell }
}
