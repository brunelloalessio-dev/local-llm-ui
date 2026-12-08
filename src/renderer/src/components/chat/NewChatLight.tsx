import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { ChatSnapshot } from './SnapshotBeforeSwitch'

/**
 * The new chat: the previous conversation crumbles into embers that rise into the flame,
 * the candle lights up and the light spreads; then a lantern stays, follows the mouse
 * or the finger and brightens while you type.
 */

// The amber of the flame as "r,g,b", ready to receive an opacity.
const AMBER = '231,163,58'
/** After a while with no gestures the drawing stops, so an app left open does not waste power. */
const REST_AFTER_MS = 10_000

// Spark: a free one with position, speed, remaining life (1 to 0), decay and radius.
// Ember: a piece of an old message, from (x0, y0) to the flame bending towards (mx, my).
type Spark = { x: number; y: number; vx: number; vy: number; life: number; decay: number; r: number }
type Ember = { x0: number; y0: number; mx: number; my: number; born: number; duration: number; r: number }

/**
 * The two canvases behind the new chat: the darkness and the light drawn over it.
 * The flame itself belongs to the empty chat, found through data-fiamma and data-inclina.
 *
 * ! It writes the CSS variable --accensione on the parent, which delays the entrance of the texts.
 *
 * @param props.chat id of the open chat; a change starts the animation again
 * @param props.snapshot where the messages of the previous chat were on screen
 * @param props.typed characters in the message box
 * @returns the two decorative canvases
 */
export function NewChatLight({
  chat,
  snapshot,
  typed
}: {
  chat: string
  snapshot: RefObject<ChatSnapshot>
  /** Characters in the message box. */
  typed: number
}) {
  const lightRef = useRef<HTMLCanvasElement>(null)
  const shadeRef = useRef<HTMLCanvasElement>(null)
  // Refs and not state: the drawing reads them at every frame without rendering React again.
  const keystrokes = useRef(typed)
  const push = useRef(0)
  const wake = useRef<() => void>(() => undefined)

  // Every keystroke gives the light a push and wakes the drawing if it was resting.
  useEffect(() => {
    if (typed === keystrokes.current) return
    keystrokes.current = typed
    push.current = 1
    wake.current()
  }, [typed])

  useLayoutEffect(() => {
    const lightCanvas = lightRef.current
    // The parent is the chat area. On first start its ref is not set yet at this point.
    const area = lightCanvas?.parentElement
    const shadeCanvas = shadeRef.current
    const light = lightCanvas?.getContext('2d')
    const shade = shadeCanvas?.getContext('2d')
    if (!area || !lightCanvas || !shadeCanvas || !light || !shade) return
    // The snapshot counts only if it was just taken: never replay the one of an earlier switch.
    const fresh = snapshot.current.chat === chat && performance.now() - snapshot.current.takenAt < 1000
    const boxes = fresh ? snapshot.current.boxes : []
    const lightUpMs = boxes.length ? 750 : 200
    area.style.setProperty('--accensione', `${lightUpMs}ms`)
    // With reduced motion nothing is drawn, but --accensione above is still needed.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let W = 0
    let H = 0
    /** Resizes both canvases to the chat area; the pixel ratio is capped to keep drawing cheap. */
    const measure = () => {
      const scale = Math.min(1.5, window.devicePixelRatio || 1)
      W = area.clientWidth
      H = area.clientHeight
      for (const [element, ctx] of [
        [lightCanvas, light],
        [shadeCanvas, shade]
      ] as const) {
        element.width = W * scale
        element.height = H * scale
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
      }
    }

    /**
     * Finds where the flame is.
     *
     * @returns [x, y] inside the canvas, or a spot near the top when there is no flame
     */
    const center = (): [number, number] => {
      const base = lightCanvas.getBoundingClientRect()
      const spot = area.querySelector('[data-fiamma]')?.getBoundingClientRect()
      if (!spot) return [W / 2, H / 3]
      return [spot.left - base.left + spot.width / 2, spot.top - base.top + spot.height * 0.62]
    }

    let sparks: Spark[] = []
    let embers: Ember[] = []
    /**
     * Throws a burst of sparks in every direction, slightly upwards.
     *
     * @param count how many
     * @param cx starting x
     * @param cy starting y
     * @param strength starting speed
     */
    const burst = (count: number, cx: number, cy: number, strength: number) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2
        const v = (0.3 + Math.random()) * strength
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - strength * 0.6,
          life: 1,
          decay: 0.014 + Math.random() * 0.02,
          r: 0.6 + Math.random() * 1.6
        })
      }
    }

    measure()
    const t0 = performance.now()
    // A ceiling on the embers, lower on narrow screens, shared among the old messages.
    const cap = W < 600 ? 220 : 380
    const perBox = Math.min(90, Math.max(8, Math.floor(cap / Math.max(1, boxes.length))))
    for (const r of boxes) {
      for (let i = 0; i < perBox && embers.length < cap; i += 1) {
        const px = r.x + Math.random() * r.w
        const py = r.y + Math.random() * r.h
        embers.push({
          x0: px,
          y0: py,
          mx: px + (Math.random() - 0.5) * 190,
          my: py - 40 - Math.random() * 130,
          born: t0 + Math.random() * 180 + (px / Math.max(1, W)) * 100,
          duration: 480 + Math.random() * 320,
          r: 0.7 + Math.random() * 1.7
        })
      }
    }

    let pointer: [number, number] | null = null
    let lantern: [number, number] | null = null
    let lit = false
    let lastGesture = t0
    let lastFrame = 0
    let frameId = 0

    /**
     * Draws a round amber glow.
     *
     * @param px centre x
     * @param py centre y
     * @param radius radius in pixels
     * @param strength opacity at the centre
     */
    const halo = (px: number, py: number, radius: number, strength: number) => {
      if (radius <= 0 || strength <= 0) return
      const g = light.createRadialGradient(px, py, 0, px, py, radius)
      g.addColorStop(0, `rgba(${AMBER},${strength})`)
      g.addColorStop(0.45, `rgba(${AMBER},${strength * 0.32})`)
      g.addColorStop(1, `rgba(${AMBER},0)`)
      light.fillStyle = g
      light.fillRect(0, 0, W, H)
    }
    /**
     * Draws one dot.
     *
     * @param px centre x
     * @param py centre y
     * @param r radius
     * @param strength opacity, clamped between 0 and 1
     * @param color fill colour
     */
    const dot = (px: number, py: number, r: number, strength: number, color: string) => {
      light.globalAlpha = Math.max(0, Math.min(1, strength))
      light.fillStyle = color
      light.beginPath()
      light.arc(px, py, r, 0, Math.PI * 2)
      light.fill()
      light.globalAlpha = 1
    }

    /**
     * Draws one frame and asks for the next one, unless everything has come to rest.
     *
     * @param now time given by requestAnimationFrame
     */
    const draw = (now: number) => {
      frameId = 0
      const intro = now - t0 < lightUpMs + 2200
      // Once the lighting is over thirty frames a second are enough.
      if (!intro && now - lastFrame < 31) {
        frameId = requestAnimationFrame(draw)
        return
      }
      // Elapsed time in 60 fps frames, so speed does not depend on the frame rate.
      const step = Math.min(3, lastFrame ? (now - lastFrame) / 16.7 : 1)
      lastFrame = now
      const t = (now - t0) / 1000
      const [cx, cy] = center()
      const flicker = 1 + 0.04 * Math.sin(t * 9) + 0.025 * Math.sin(t * 23)
      const resting = now - lastGesture > REST_AFTER_MS
      light.clearRect(0, 0, W, H)
      shade.clearRect(0, 0, W, H)

      if (now - t0 >= lightUpMs) {
        if (!lit) {
          lit = true
          burst(34, cx, cy, 3.4)
        }
        const s = (now - t0 - lightUpMs) / 1000
        const p = Math.min(1, s / 1.2)
        const e = 1 - Math.pow(1 - p, 3)
        const settle = Math.min(1, Math.max(0, (s - 0.9) / 1.1))
        halo(cx, cy, (60 + e * 420) * flicker, 0.44 - 0.29 * e)
        if (p < 1) {
          light.strokeStyle = `rgba(242,201,138,${(1 - p) * 0.38})`
          light.lineWidth = 1.5
          light.beginPath()
          light.arc(cx, cy, e * 580, 0, Math.PI * 2)
          light.stroke()
        }

        // The lantern: follows the mouse or the finger, otherwise sways on its own.
        const target: [number, number] = pointer ?? [cx + Math.sin(t * 0.7) * 90, cy + 90 + Math.sin(t * 1.1) * 36]
        lantern ??= [cx, cy]
        const approach = 1 - Math.pow(0.92, step)
        lantern[0] += (target[0] - lantern[0]) * approach
        lantern[1] += (target[1] - lantern[1]) * approach
        push.current *= Math.pow(0.93, step)
        const liveliness = push.current
        const typedLength = Math.min(keystrokes.current, 60)
        const radius = (220 + typedLength * 2.6 + liveliness * 60) * flicker
        halo(lantern[0], lantern[1], radius, (0.13 + liveliness * 0.1) * settle)
        halo(cx, cy, 100 + typedLength * 2 + liveliness * 50, (0.1 + liveliness * 0.18) * settle)

        const flame = area.querySelector<HTMLElement>('[data-inclina]')
        if (flame) {
          flame.style.rotate = `${Math.max(-12, Math.min(12, ((lantern[0] - cx) / W) * 34)) * settle}deg`
          flame.style.scale = String(1 + liveliness * 0.12)
        }

        // Darkens the whole area, then cuts holes in the dark around the lantern and below the flame.
        const darkness = 0.38 * settle
        if (darkness > 0) {
          shade.fillStyle = `rgba(0,0,0,${darkness})`
          shade.fillRect(0, 0, W, H)
          shade.globalCompositeOperation = 'destination-out'
          for (const [px, py, r] of [
            [lantern[0], lantern[1], radius * 1.15],
            [cx, cy + 130, Math.min(360, W * 0.7) + typedLength * 3]
          ]) {
            const g = shade.createRadialGradient(px, py, 0, px, py, r)
            g.addColorStop(0, 'rgba(0,0,0,1)')
            g.addColorStop(0.55, 'rgba(0,0,0,0.8)')
            g.addColorStop(1, 'rgba(0,0,0,0)')
            shade.fillStyle = g
            shade.fillRect(0, 0, W, H)
          }
          shade.globalCompositeOperation = 'source-over'
        }

        if (s > 1.2 && !resting && Math.random() < 0.09 * step) {
          sparks.push({
            x: Math.random() * W,
            y: H + 4,
            vx: (Math.random() - 0.5) * 0.35,
            vy: -0.45 - Math.random() * 0.6,
            life: 1,
            decay: 0.0035,
            r: 0.6 + Math.random() * 1.4
          })
        }
      }

      sparks = sparks.filter((q) => {
        q.x += q.vx * step
        q.y += q.vy * step
        q.vx *= Math.pow(0.98, step)
        q.vy = q.vy * Math.pow(0.98, step) - 0.006 * step
        q.life -= q.decay * step
        if (q.life <= 0) return false
        dot(q.x, q.y, q.r, q.life, '#f2c98a')
        return true
      })
      embers = embers.filter((q) => {
        const p = (now - q.born) / q.duration
        if (p >= 1) return false
        const e = p < 0 ? 0 : p * p * (3 - 2 * p)
        const u = 1 - e
        dot(
          u * u * q.x0 + 2 * u * e * q.mx + e * e * cx,
          u * u * q.y0 + 2 * u * e * q.my + e * e * cy,
          q.r * (1 - e * 0.5),
          p < 0 ? 0.5 : (1 - e) * 2.4,
          e < 0.35 ? '#f4efe6' : '#e7a33a'
        )
        return true
      })

      if (!resting || intro || sparks.length) frameId = requestAnimationFrame(draw)
    }

    /** Notes a gesture and restarts the drawing if it had stopped. */
    const restart = () => {
      lastGesture = performance.now()
      if (!frameId) {
        lastFrame = 0
        frameId = requestAnimationFrame(draw)
      }
    }
    wake.current = restart
    /**
     * Moves the lantern to the pointer, or lets it sway again when the pointer leaves the chat.
     *
     * @param event the pointer event on the window
     */
    const onPointer = (event: PointerEvent) => {
      const base = lightCanvas.getBoundingClientRect()
      const px = event.clientX - base.left
      const py = event.clientY - base.top
      pointer = px >= 0 && px <= base.width && py >= 0 && py <= base.height ? [px, py] : null
      restart()
    }
    const resizes = new ResizeObserver(() => {
      measure()
      restart()
    })
    resizes.observe(area)
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })
    window.addEventListener('focus', restart)
    restart()

    return () => {
      if (frameId) cancelAnimationFrame(frameId)
      frameId = 0
      wake.current = () => undefined
      resizes.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('focus', restart)
    }
  }, [chat, snapshot])

  return (
    <>
      <canvas
        ref={shadeRef}
        aria-hidden="true"
        className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full"
      />
      <canvas
        ref={lightRef}
        aria-hidden="true"
        className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
      />
    </>
  )
}
