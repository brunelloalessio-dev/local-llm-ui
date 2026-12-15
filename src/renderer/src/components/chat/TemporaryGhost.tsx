import { useEffect, useRef } from 'react'

/** How far the ghost may stray from its place, in pixels, and how fast it catches up with the pointer. */
const REACH = 110
const EASE = 0.07

/**
 * The curious ghost of the temporary chat: it floats in its place, drifts toward the mouse or the
 * finger, looks at it with its eyes and blinks. With reduced motion (or a system that asks for it) it
 * only floats in place.
 *
 * ! It moves through a ref and `requestAnimationFrame`: no React render per frame.
 *
 * @param props.size width of the ghost in pixels
 * @returns a decorative SVG that moves by itself
 */
export function TemporaryGhost({ size = 56 }: { size?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const eyes = useRef<SVGGElement>(null)

  useEffect(() => {
    const element = box.current
    const look = eyes.current
    if (!element || !look) return
    const still =
      document.documentElement.classList.contains('less-motion') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Where the pointer is, in the page; null until it moves, and again after it leaves the window.
    let pointer: { x: number; y: number } | null = null
    /** Remembers where the pointer is. */
    const move = (event: PointerEvent) => (pointer = { x: event.clientX, y: event.clientY })
    /** Forgets the pointer when it leaves the window. */
    const leave = () => (pointer = null)
    if (!still) {
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerdown', move)
      document.documentElement.addEventListener('pointerleave', leave)
    }
    let x = 0
    let y = 0
    let frame = 0
    /** One step: float, drift toward the pointer, turn the eyes. @param time the time of the frame, in ms */
    const step = (time: number) => {
      const place = element.getBoundingClientRect()
      // The centre of the ghost where it would rest: its box minus the drift already applied.
      const home = { x: place.left + place.width / 2 - x, y: place.top + place.height / 2 - y }
      let targetX = 0
      let targetY = 0
      if (pointer) {
        const dx = pointer.x - home.x
        const dy = pointer.y - home.y
        const distance = Math.hypot(dx, dy) || 1
        const pull = Math.min(REACH, distance * 0.35)
        targetX = (dx / distance) * pull
        // Never down over the title: it leans, it does not sit on the words.
        targetY = Math.min((dy / distance) * pull, 6)
        // The pupils go the same way, a little.
        look.style.transform = `translate(${(dx / distance) * 2.2}px, ${(dy / distance) * 1.6}px)`
      } else {
        look.style.transform = ''
      }
      x += (targetX - x) * EASE
      y += (targetY - y) * EASE
      const bob = Math.sin(time / 700) * 4
      element.style.transform = `translate(${x}px, ${y + bob}px) rotate(${x / 14}deg)`
      frame = requestAnimationFrame(step)
    }
    if (still) {
      element.style.animation = 'none'
    } else {
      frame = requestAnimationFrame(step)
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={box} className="inline-block will-change-transform" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path className="fill-ghost" d="M10 58V30C10 15 19 6 32 6s22 9 22 24v28l-7.3-6-7.3 6-7.4-6-7.3 6-7.4-6Z" />
        <g ref={eyes}>
          <ellipse className="fantasma-occhio fill-ghost-ink" cx="24" cy="30" rx="3.4" ry="4.6" />
          <ellipse className="fantasma-occhio fill-ghost-ink" cx="40" cy="30" rx="3.4" ry="4.6" />
        </g>
        <ellipse className="fill-ghost-ink" cx="32" cy="42" rx="2.6" ry="3" opacity="0.7" />
      </svg>
    </div>
  )
}
