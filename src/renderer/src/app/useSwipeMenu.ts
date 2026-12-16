import { useEffect, useRef, useState, type RefObject } from 'react'
import { SWIPE_FLICK, sidewaysScroller, settle } from './swipe'
import { useLatest } from './useLatest'

/**
 * The phone menu, which follows the finger.
 *
 * While the finger moves, how far it is open goes straight to the `--menu-open` style of the shell,
 * so nothing is drawn again by React and the movement keeps up with the hand.
 *
 * @param pageReady True once the page is drawn: only then there is an element to listen on.
 * @param settingsRef True while something is open over the chat, when swiping is ignored.
 * @returns `menu` and `setMenu` for open or closed, and `shell`, the ref for the element that receives the touches.
 */
export function useSwipeMenu(pageReady: boolean, settingsRef: RefObject<boolean>) {
  const [menu, setMenu] = useState(false)
  const shell = useRef<HTMLDivElement>(null)
  // The listeners are attached once: they read the current values from refs.
  const menuRef = useLatest(menu)

  // The resting position, also after a swipe that goes back where it was.
  useEffect(() => {
    if (shell.current) settle(shell.current, menu)
  }, [menu, pageReady])

  useEffect(() => {
    const el = shell.current
    if (!pageReady || !el) return
    let startX = 0
    let startY = 0
    let base = 0
    let axis: '' | 'x' | 'y' = ''
    let active = false
    /** Where the drawer is while dragging, 0 to 1, and null otherwise. */
    let value: number | null = null
    /** The last two places of the finger, to read its speed. */
    let last = { x: 0, at: 0 }
    let before = { x: 0, at: 0 }

    /** Finger down: decides whether this touch may become a swipe of the menu. */
    function down(event: TouchEvent) {
      if (window.innerWidth >= 768 || settingsRef.current) return
      if (event.touches.length !== 1) return
      const touch = event.touches[0]
      const target = event.target
      const fromEdge = touch.clientX < 28 || (target instanceof Element && !!target.closest('.menu-presa'))
      // ! A sheet opened from the sidebar keeps its touches: closing the menu would leave it under the chat.
      if (target instanceof Element && target.closest('.sheet-shade, [role="dialog"]')) return
      // * The veil over the chat moved aside is a button, and a swipe on it must close the menu.
      const onControl =
        target instanceof Element && !!target.closest('input, textarea, button:not(.phone-shade), select, a')
      // A table or a line of ideas that scrolls sideways keeps the finger for itself.
      if (!fromEdge && (onControl || sidewaysScroller(target))) return
      // ! Keeps the browser from using a swipe from the edge for itself, like «back». Needs `passive: false` below.
      // ! Not on a control: preventing `touchstart` also cancels the tap, and the menu button reaches the edge.
      if (fromEdge && !onControl && !menuRef.current) event.preventDefault()
      startX = touch.clientX
      startY = touch.clientY
      last = before = { x: startX, at: event.timeStamp }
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
      before = last
      last = { x: touch.clientX, at: event.timeStamp }
      const width = el!.querySelector<HTMLElement>('.phone-drawer')?.offsetWidth || window.innerWidth
      value = Math.min(1, Math.max(0, base + dx / width))
      el!.dataset.menu = 'drag'
      el!.style.setProperty('--menu-open', String(value))
    }

    /** Finger up: a quick flick decides by its direction, a slow drag by where it stopped. */
    function up(event: TouchEvent) {
      active = false
      if (value == null) return
      const speed = (last.x - before.x) / Math.max(1, last.at - before.at)
      // A finger that stopped before lifting is not a flick.
      const flick = event.timeStamp - last.at < 80 && Math.abs(speed) > SWIPE_FLICK
      const open = flick ? speed > 0 : value > 0.5
      value = null
      settle(el!, open)
      setMenu(open)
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

  return { menu, setMenu, shell }
}
