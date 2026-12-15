// What moves Bit: the pointer, the clicks, what is being written, the time without anything happening.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { BIT_H, BIT_W, STILL, drawBit, drawParticles, type BitState, type Grid, type Particle } from './bitSprite'

/** One frame every this many milliseconds: pixel drawings move in steps, not smoothly. */
const FRAME_MS = 95
/** After this long without the pointer or the keyboard, Bit falls asleep. */
const SLEEP_MS = 7000
/** Four clicks in this many frames make a party. */
const PARTY_FRAMES = 20

/** What the animation remembers between frames, outside React. */
type Live = {
  f: number
  clickAt: number
  clicks: number[]
  partyUntil: number
  parts: Particle[]
  pointer: { x: number; y: number; speed: number; last: number }
  typingUntil: number
}

/** @returns true when the page asks for less motion, here or in the system */
const calm = (): boolean =>
  document.documentElement.classList.contains('less-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches

/** @param value a distance in pixels of the drawing @returns one step towards it, or none when close */
const step = (value: number): -1 | 0 | 1 => (value > 4 ? 1 : value < -4 ? -1 : 0)

/**
 * The state of one frame, from where the pointer is with respect to the drawing.
 *
 * @param live - what the animation remembers
 * @param box - where the drawing is on screen
 * @param now - the time
 * @returns the frame
 */
function frameState(live: Live, box: DOMRect, now: number): BitState {
  const cell = box.width / BIT_W
  const px = (live.pointer.x - box.left) / cell
  const py = (live.pointer.y - box.top) / cell
  const dx = px - BIT_W / 2
  const dy = py - 15
  const distance = Math.hypot(dx, dy)
  const sleep = now - live.pointer.last > SLEEP_MS && now > live.typingUntil
  const seen = live.pointer.x > -1000 && !sleep
  return {
    f: live.f,
    look: seen ? { dx: step(dx), dy: step(dy) } : { dx: 0, dy: 0 },
    near: seen && distance < 26,
    over: seen && Math.abs(dx) < 8 && Math.abs(dy) < 9,
    fast: live.pointer.speed > 28 && distance < 60,
    sleep,
    typing: now < live.typingUntil,
    age: live.f - live.clickAt,
    blink: live.f % 41 < 2
  }
}

/**
 * Animates Bit: about ten frames a second while the page is visible, still with «Less motion».
 *
 * @param typing - changes whenever something is written in the message box
 * @returns the drawing to show, its opacity, the element to measure and the click handler
 */
export function useBit(typing: string): {
  grid: Grid
  opacity: number
  box: RefObject<SVGSVGElement | null>
  onPoke: () => void
} {
  const box = useRef<SVGSVGElement | null>(null)
  const [frame, setFrame] = useState(() => drawBit(STILL, () => undefined))
  const live = useRef<Live>({
    f: 0,
    clickAt: -99,
    clicks: [],
    partyUntil: -1,
    parts: [],
    // `last` is set when the animation starts: reading the clock while drawing is not allowed.
    pointer: { x: -10_000, y: -10_000, speed: 0, last: 0 },
    typingUntil: 0
  })
  const first = useRef(true)

  useEffect(() => {
    // The first value is the draft already there when the chat opens: that is not writing.
    if (first.current) {
      first.current = false
      return
    }
    live.current.typingUntil = Date.now() + 900
    live.current.pointer.last = Date.now()
  }, [typing])

  useEffect(() => {
    let still = false
    live.current.pointer.last = Date.now()
    /** Follows the pointer anywhere on the page, and how fast it goes. */
    const onMove = (event: PointerEvent) => {
      const pointer = live.current.pointer
      if (pointer.x > -1000)
        pointer.speed = Math.max(
          pointer.speed,
          Math.min(90, Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y))
        )
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.last = Date.now()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    const timer = window.setInterval(() => {
      if (document.hidden || !box.current) return
      if (calm()) {
        if (!still) setFrame(drawBit(STILL, () => undefined))
        still = true
        return
      }
      still = false
      const state = live.current
      state.f += 1
      state.pointer.speed *= 0.55
      const parts = state.parts
      /** Adds a particle to the scene. */
      const spawn = (x: number, y: number, kind: string, vx: number, vy: number, life: number) =>
        parts.push({ x, y, kind, vx, vy, life })
      const drawn = drawBit(frameState(state, box.current.getBoundingClientRect(), Date.now()), spawn)
      if (state.partyUntil > state.f) {
        const colours = ['y', 'm', 'n', 'p', 'o', 'l']
        spawn(
          Math.floor(Math.random() * BIT_W),
          0,
          colours[state.f % colours.length],
          (state.f % 3) * 0.3 - 0.3,
          0.8,
          BIT_H
        )
      }
      state.parts = drawParticles(drawn.grid, parts)
      setFrame(drawn)
    }, FRAME_MS)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.clearInterval(timer)
    }
  }, [])

  /** A click on Bit: a spin, and with four in a row a party. */
  const onPoke = () => {
    const state = live.current
    state.clickAt = state.f
    state.pointer.last = Date.now()
    state.clicks = [...state.clicks.filter((at) => state.f - at < PARTY_FRAMES), state.f]
    if (state.clicks.length >= 4) {
      state.partyUntil = state.f + 28
      state.clicks = []
    }
  }

  return { grid: frame.grid, opacity: frame.opacity, box, onPoke }
}
