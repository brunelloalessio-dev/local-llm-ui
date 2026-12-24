// The canvases behind a new chat: embers of the previous one, then a lantern that follows the pointer.
// Kept out of the component so the drawing is not one function of a few hundred lines.

// The amber of the flame as "r,g,b", ready to receive an opacity.
const AMBER = '231,163,58'
/** After a while with no gestures the drawing stops, so an app left open does not waste power. */
const REST_AFTER_MS = 10_000

// Spark: a free one with position, speed, remaining life (1 to 0), decay and radius.
// Ember: a piece of an old message, from (x0, y0) to the flame bending towards (mx, my).
type Spark = { x: number; y: number; vx: number; vy: number; life: number; decay: number; r: number }
type Ember = { x0: number; y0: number; mx: number; my: number; born: number; duration: number; r: number }
type Box = { x: number; y: number; w: number; h: number }

/** What one frame reads and changes. */
type Scene = {
  area: HTMLElement
  lightCanvas: HTMLCanvasElement
  light: CanvasRenderingContext2D
  shade: CanvasRenderingContext2D
  W: number
  H: number
  sparks: Spark[]
  embers: Ember[]
  pointer: [number, number] | null
  lantern: [number, number] | null
  lit: boolean
  /** The light of the flame: 1 lit, towards 0 while it is blown out. */
  glow: number
  lastGesture: number
  lastFrame: number
  frameId: number
  t0: number
  lightUpMs: number
  keystrokes: { current: number }
  push: { current: number }
}

/**
 * Resizes both canvases to the chat area. The pixel ratio is capped to keep drawing cheap.
 *
 * @param scene - the canvases and their size
 * @param shadeCanvas - the darkness canvas, resized together with the light
 * @param shade - its context
 * @returns nothing
 */
function measure(scene: Scene, shadeCanvas: HTMLCanvasElement, shade: CanvasRenderingContext2D): void {
  const scale = Math.min(1.5, window.devicePixelRatio || 1)
  scene.W = scene.area.clientWidth
  scene.H = scene.area.clientHeight
  for (const [element, ctx] of [
    [scene.lightCanvas, scene.light],
    [shadeCanvas, shade]
  ] as const) {
    element.width = scene.W * scale
    element.height = scene.H * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }
}

/**
 * Finds where the flame is.
 *
 * @param scene - the chat area and the light canvas
 * @returns [x, y] inside the canvas, or a spot near the top when there is no flame
 */
function center(scene: Scene): [number, number] {
  const base = scene.lightCanvas.getBoundingClientRect()
  const spot = scene.area.querySelector('[data-fiamma]')?.getBoundingClientRect()
  if (!spot) return [scene.W / 2, scene.H / 3]
  return [spot.left - base.left + spot.width / 2, spot.top - base.top + spot.height * 0.62]
}

/**
 * Throws a burst of sparks in every direction, slightly upwards.
 *
 * @param scene - where the sparks are kept
 * @param count - how many
 * @param cx - starting x
 * @param cy - starting y
 * @param strength - starting speed
 * @returns nothing
 */
function burst(scene: Scene, count: number, cx: number, cy: number, strength: number): void {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2
    const v = (0.3 + Math.random()) * strength
    scene.sparks.push({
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

/**
 * One ember per sample of each old message, under a ceiling that is lower on a narrow screen.
 *
 * @param scene - where the embers are kept
 * @param boxes - where the old messages were
 * @returns nothing
 */
function seedEmbers(scene: Scene, boxes: Box[]): void {
  const cap = scene.W < 600 ? 220 : 380
  const perBox = Math.min(90, Math.max(8, Math.floor(cap / Math.max(1, boxes.length))))
  for (const box of boxes) {
    for (let i = 0; i < perBox && scene.embers.length < cap; i += 1) {
      const px = box.x + Math.random() * box.w
      const py = box.y + Math.random() * box.h
      scene.embers.push({
        x0: px,
        y0: py,
        mx: px + (Math.random() - 0.5) * 190,
        my: py - 40 - Math.random() * 130,
        born: scene.t0 + Math.random() * 180 + (px / Math.max(1, scene.W)) * 100,
        duration: 480 + Math.random() * 320,
        r: 0.7 + Math.random() * 1.7
      })
    }
  }
}

/**
 * Draws a round amber glow.
 *
 * @param light - the light canvas
 * @param width - canvas width
 * @param height - canvas height
 * @param px - centre x
 * @param py - centre y
 * @param radius - radius in pixels
 * @param strength - opacity at the centre
 * @returns nothing
 */
function halo(
  light: CanvasRenderingContext2D,
  width: number,
  height: number,
  px: number,
  py: number,
  radius: number,
  strength: number
): void {
  if (radius <= 0 || strength <= 0) return
  const gradient = light.createRadialGradient(px, py, 0, px, py, radius)
  gradient.addColorStop(0, `rgba(${AMBER},${strength})`)
  gradient.addColorStop(0.45, `rgba(${AMBER},${strength * 0.32})`)
  gradient.addColorStop(1, `rgba(${AMBER},0)`)
  light.fillStyle = gradient
  light.fillRect(0, 0, width, height)
}

/**
 * Draws one dot.
 *
 * @param light - the light canvas
 * @param px - centre x
 * @param py - centre y
 * @param radius - radius
 * @param strength - opacity, clamped between 0 and 1
 * @param color - fill colour
 * @returns nothing
 */
function dot(
  light: CanvasRenderingContext2D,
  px: number,
  py: number,
  radius: number,
  strength: number,
  color: string
): void {
  light.globalAlpha = Math.max(0, Math.min(1, strength))
  light.fillStyle = color
  light.beginPath()
  light.arc(px, py, radius, 0, Math.PI * 2)
  light.fill()
  light.globalAlpha = 1
}

/**
 * The glow, the lantern and the darkness, once the candle has lit.
 *
 * @param scene - the frame
 * @param now - time given by requestAnimationFrame
 * @param step - elapsed time in 60 fps frames
 * @param flicker - the small waver of the flame
 * @param resting - true when no one has touched the chat for a while
 * @param cx - flame x
 * @param cy - flame y
 * @returns nothing
 */
function paintLit(
  scene: Scene,
  now: number,
  step: number,
  flicker: number,
  resting: boolean,
  cx: number,
  cy: number
): void {
  if (now - scene.t0 < scene.lightUpMs) return
  if (!scene.lit) {
    scene.lit = true
    burst(scene, 34, cx, cy, 3.4)
  }
  const seconds = (now - scene.t0 - scene.lightUpMs) / 1000
  const progress = Math.min(1, seconds / 1.2)
  const eased = 1 - Math.pow(1 - progress, 3)
  const settle = Math.min(1, Math.max(0, (seconds - 0.9) / 1.1))
  // Blown out, the light around the flame goes with it and comes back when it lights again.
  const blownOut = scene.area.querySelector('[data-spenta]') !== null
  scene.glow += ((blownOut ? 0 : 1) - scene.glow) * (1 - Math.pow(0.85, step))
  halo(scene.light, scene.W, scene.H, cx, cy, (60 + eased * 420) * flicker, (0.44 - 0.29 * eased) * scene.glow)
  if (progress < 1) {
    scene.light.strokeStyle = `rgba(242,201,138,${(1 - progress) * 0.38})`
    scene.light.lineWidth = 1.5
    scene.light.beginPath()
    scene.light.arc(cx, cy, eased * 580, 0, Math.PI * 2)
    scene.light.stroke()
  }
  const t = (now - scene.t0) / 1000
  // The lantern follows the pointer, otherwise it sways on its own.
  const sway: [number, number] = scene.pointer ?? [cx + Math.sin(t * 0.7) * 90, cy + 90 + Math.sin(t * 1.1) * 36]
  scene.lantern ??= [cx, cy]
  const approach = 1 - Math.pow(0.92, step)
  scene.lantern[0] += (sway[0] - scene.lantern[0]) * approach
  scene.lantern[1] += (sway[1] - scene.lantern[1]) * approach
  scene.push.current *= Math.pow(0.93, step)
  const liveliness = scene.push.current
  const typedLength = Math.min(scene.keystrokes.current, 60)
  const radius = (220 + typedLength * 2.6 + liveliness * 60) * flicker
  halo(scene.light, scene.W, scene.H, scene.lantern[0], scene.lantern[1], radius, (0.13 + liveliness * 0.1) * settle)
  halo(
    scene.light,
    scene.W,
    scene.H,
    cx,
    cy,
    100 + typedLength * 2 + liveliness * 50,
    (0.1 + liveliness * 0.18) * settle * scene.glow
  )
  tiltFlame(scene, cx, settle, liveliness)
  cutDarkness(scene, radius, typedLength, settle, cx, cy)
  if (seconds > 1.2 && !resting && Math.random() < 0.09 * step) {
    scene.sparks.push({
      x: Math.random() * scene.W,
      y: scene.H + 4,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.45 - Math.random() * 0.6,
      life: 1,
      decay: 0.0035,
      r: 0.6 + Math.random() * 1.4
    })
  }
}

/**
 * Leans the flame towards the lantern.
 *
 * @param scene - the chat area
 * @param cx - flame x
 * @param settle - how far the entrance has settled, 0 to 1
 * @param liveliness - the push left by the last keystrokes
 * @returns nothing
 */
function tiltFlame(scene: Scene, cx: number, settle: number, liveliness: number): void {
  const flame = scene.area.querySelector<HTMLElement>('[data-inclina]')
  if (!flame || !scene.lantern) return
  flame.style.rotate = `${Math.max(-12, Math.min(12, ((scene.lantern[0] - cx) / scene.W) * 34)) * settle}deg`
  flame.style.scale = String(1 + liveliness * 0.12)
}

/**
 * Darkens the chat, then cuts holes around the lantern and below the flame.
 *
 * @param scene - the darkness canvas
 * @param radius - lantern radius
 * @param typedLength - how much has been typed, capped
 * @param settle - how far the entrance has settled
 * @param cx - flame x
 * @param cy - flame y
 * @returns nothing
 */
function cutDarkness(scene: Scene, radius: number, typedLength: number, settle: number, cx: number, cy: number): void {
  // The light page has nothing to darken: a grey veil would only make it look dirty.
  const darkness = document.documentElement.classList.contains('light') ? 0 : 0.38 * settle
  if (darkness <= 0 || !scene.lantern) return
  scene.shade.fillStyle = `rgba(0,0,0,${darkness})`
  scene.shade.fillRect(0, 0, scene.W, scene.H)
  scene.shade.globalCompositeOperation = 'destination-out'
  for (const [px, py, hole] of [
    [scene.lantern[0], scene.lantern[1], radius * 1.15],
    [cx, cy + 130, Math.min(360, scene.W * 0.7) + typedLength * 3]
  ]) {
    const gradient = scene.shade.createRadialGradient(px, py, 0, px, py, hole)
    gradient.addColorStop(0, 'rgba(0,0,0,1)')
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.8)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    scene.shade.fillStyle = gradient
    scene.shade.fillRect(0, 0, scene.W, scene.H)
  }
  scene.shade.globalCompositeOperation = 'source-over'
}

/**
 * Moves the sparks and the embers and draws the ones still alive.
 *
 * @param scene - the particles
 * @param now - time given by requestAnimationFrame
 * @param step - elapsed time in 60 fps frames
 * @param cx - flame x
 * @param cy - flame y
 * @returns nothing
 */
function paintParticles(scene: Scene, now: number, step: number, cx: number, cy: number): void {
  scene.sparks = scene.sparks.filter((spark) => {
    spark.x += spark.vx * step
    spark.y += spark.vy * step
    spark.vx *= Math.pow(0.98, step)
    spark.vy = spark.vy * Math.pow(0.98, step) - 0.006 * step
    spark.life -= spark.decay * step
    if (spark.life <= 0) return false
    dot(scene.light, spark.x, spark.y, spark.r, spark.life, '#f2c98a')
    return true
  })
  scene.embers = scene.embers.filter((ember) => {
    const progress = (now - ember.born) / ember.duration
    if (progress >= 1) return false
    const eased = progress < 0 ? 0 : progress * progress * (3 - 2 * progress)
    const rest = 1 - eased
    dot(
      scene.light,
      rest * rest * ember.x0 + 2 * rest * eased * ember.mx + eased * eased * cx,
      rest * rest * ember.y0 + 2 * rest * eased * ember.my + eased * eased * cy,
      ember.r * (1 - eased * 0.5),
      progress < 0 ? 0.5 : (1 - eased) * 2.4,
      eased < 0.35 && !document.documentElement.classList.contains('light') ? '#f4efe6' : '#e7a33a'
    )
    return true
  })
}

/**
 * Draws one frame and asks for the next, unless everything has come to rest.
 *
 * @param scene - the frame
 * @param now - time given by requestAnimationFrame
 * @returns nothing
 */
function drawFrame(scene: Scene, now: number): void {
  scene.frameId = 0
  const intro = now - scene.t0 < scene.lightUpMs + 2200
  // Once the lighting is over thirty frames a second are enough.
  if (!intro && now - scene.lastFrame < 31) {
    scene.frameId = requestAnimationFrame((time) => drawFrame(scene, time))
    return
  }
  // Elapsed time in 60 fps frames, so speed does not depend on the frame rate.
  const step = Math.min(3, scene.lastFrame ? (now - scene.lastFrame) / 16.7 : 1)
  scene.lastFrame = now
  const t = (now - scene.t0) / 1000
  const [cx, cy] = center(scene)
  const flicker = 1 + 0.04 * Math.sin(t * 9) + 0.025 * Math.sin(t * 23)
  const resting = now - scene.lastGesture > REST_AFTER_MS
  scene.light.clearRect(0, 0, scene.W, scene.H)
  scene.shade.clearRect(0, 0, scene.W, scene.H)
  paintLit(scene, now, step, flicker, resting, cx, cy)
  paintParticles(scene, now, step, cx, cy)
  if (!resting || intro || scene.sparks.length) scene.frameId = requestAnimationFrame((time) => drawFrame(scene, time))
}

/**
 * Starts the canvases of a new chat and returns how to stop them.
 *
 * @param area - the chat area; `--accensione` is already set on it
 * @param lightCanvas - the light
 * @param shadeCanvas - the darkness
 * @param light - the light context
 * @param shade - the darkness context
 * @param boxes - where the previous messages were
 * @param lightUpMs - how long the candle takes to light
 * @param keystrokes - characters typed, read every frame
 * @param push - the push of the last keystroke, from 1 down to 0
 * @param wake - filled with the function that restarts a resting drawing
 * @returns the cleanup
 */
export function mountNewChatLight(
  area: HTMLElement,
  lightCanvas: HTMLCanvasElement,
  shadeCanvas: HTMLCanvasElement,
  light: CanvasRenderingContext2D,
  shade: CanvasRenderingContext2D,
  boxes: Box[],
  lightUpMs: number,
  keystrokes: { current: number },
  push: { current: number },
  wake: { current: () => void }
): () => void {
  const t0 = performance.now()
  const scene: Scene = {
    area,
    lightCanvas,
    light,
    shade,
    W: 0,
    H: 0,
    sparks: [],
    embers: [],
    pointer: null,
    lantern: null,
    lit: false,
    glow: 1,
    lastGesture: t0,
    lastFrame: 0,
    frameId: 0,
    t0,
    lightUpMs,
    keystrokes,
    push
  }
  measure(scene, shadeCanvas, shade)
  seedEmbers(scene, boxes)
  /** Notes a gesture and restarts the drawing if it had stopped. */
  const restart = () => {
    scene.lastGesture = performance.now()
    if (!scene.frameId) {
      scene.lastFrame = 0
      scene.frameId = requestAnimationFrame((time) => drawFrame(scene, time))
    }
  }
  wake.current = restart
  /**
   * Moves the lantern to the pointer, or lets it sway again when the pointer leaves the chat.
   *
   * @param event - the pointer event on the window
   */
  const onPointer = (event: PointerEvent) => {
    const base = lightCanvas.getBoundingClientRect()
    const px = event.clientX - base.left
    const py = event.clientY - base.top
    scene.pointer = px >= 0 && px <= base.width && py >= 0 && py <= base.height ? [px, py] : null
    restart()
  }
  const resizes = new ResizeObserver(() => {
    measure(scene, shadeCanvas, shade)
    restart()
  })
  resizes.observe(area)
  window.addEventListener('pointermove', onPointer, { passive: true })
  window.addEventListener('pointerdown', onPointer, { passive: true })
  // The candle can be blown out from the keyboard while the drawing rests.
  window.addEventListener('keydown', restart)
  window.addEventListener('focus', restart)
  restart()
  return () => {
    if (scene.frameId) cancelAnimationFrame(scene.frameId)
    scene.frameId = 0
    wake.current = () => undefined
    resizes.disconnect()
    window.removeEventListener('pointermove', onPointer)
    window.removeEventListener('pointerdown', onPointer)
    window.removeEventListener('keydown', restart)
    window.removeEventListener('focus', restart)
  }
}
