import { useEffect, useRef, useState, type RefObject } from 'react'

/** The phone menu, which follows the finger from the left edge. */
export function useSwipeMenu(paginaPronta: boolean, settingsRef: RefObject<boolean>) {
  const [menu, setMenu] = useState(false)
  const [trascina, setTrascina] = useState<number | null>(null)
  const shell = useRef<HTMLDivElement>(null)
  const menuRef = useRef(menu)
  const dragRef = useRef<number | null>(null)
  menuRef.current = menu

  useEffect(() => {
    const el = shell.current
    if (!paginaPronta || !el) return
    let startX = 0
    let startY = 0
    let base = 0
    let axis: '' | 'x' | 'y' = ''
    let active = false

    function setLive(value: number | null) {
      dragRef.current = value
      setTrascina(value)
    }

    function down(event: TouchEvent) {
      if (window.innerWidth >= 768 || settingsRef.current) return
      if (event.touches.length !== 1) return
      const touch = event.touches[0]
      const target = event.target
      const bordo = touch.clientX < 28 || (target instanceof Element && !!target.closest('.menu-presa'))
      if (!bordo && target instanceof Element && target.closest('input, textarea, button, select, a')) return
      if (bordo && !menuRef.current) event.preventDefault()
      startX = touch.clientX
      startY = touch.clientY
      base = menuRef.current ? 1 : 0
      axis = ''
      active = true
    }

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
  }, [paginaPronta])

  return { menu, setMenu, trascina, shell }
}
