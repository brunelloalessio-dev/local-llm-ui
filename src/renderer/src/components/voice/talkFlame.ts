// The drawing of «Parla con Fioca»: a candle whose flame grows with the voice, rings of light that spread
// and sparks that rise. It is drawn the same way full screen and in the small ball, only the scale changes.
import type { TalkPhase } from '../../../../shared/voiceTalk'

/** The colours of the drawing, read from the theme so that the light theme swaps them. */
export type FlamePalette = { glow: string; wax: string; core: string }

/** What one frame needs. */
export type FlameFrame = {
  /** Seconds since the start. */
  time: number
  /** Voice level from 0 to 1. */
  level: number
  phase: TalkPhase
  /** Less movement: a slow breath, no sparks, no rings. */
  calm: boolean
}

/**
 * Reads the amber and the cream of the theme.
 *
 * @returns the colours, as CSS `rgb(...)` strings
 */
export function readPalette(): FlamePalette {
  const style = getComputedStyle(document.documentElement)
  const channels = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).join(' ')
  return {
    glow: `rgb(${channels('--accent')})`,
    wax: `rgb(${channels('--cream')})`,
    core: `rgb(${channels('--cream')})`
  }
}

/**
 * Draws the flame itself, a drop of two curves with a lighter core.
 *
 * @param c - the canvas context
 * @param x - horizontal middle of the base
 * @param y - the base
 * @param scale - size factor
 * @param level - voice level from 0 to 1
 * @param time - seconds, for the flicker
 * @param palette - the colours
 */
function drawFlame(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  level: number,
  time: number,
  palette: FlamePalette
) {
  const height = (70 + level * 48) * scale
  const width = (22 + level * 15) * scale
  const lean = Math.sin(time * 6) * 3 * scale * (0.4 + level)
  c.fillStyle = palette.glow
  c.beginPath()
  c.moveTo(x, y - height)
  c.bezierCurveTo(x + width + lean, y - height * 0.35, x + width, y, x, y)
  c.bezierCurveTo(x - width, y, x - width + lean, y - height * 0.35, x, y - height)
  c.fill()
  c.fillStyle = palette.core
  c.globalAlpha = 0.9
  c.beginPath()
  c.moveTo(x, y - height * 0.55)
  c.bezierCurveTo(x + width * 0.5, y - height * 0.2, x + width * 0.4, y, x, y)
  c.bezierCurveTo(x - width * 0.4, y, x - width * 0.5, y - height * 0.2, x, y - height * 0.55)
  c.fill()
  c.globalAlpha = 1
}

/**
 * Draws the rings of light that spread from the flame, wider and brighter with the voice.
 *
 * @param c - the canvas context
 * @param x - horizontal middle
 * @param y - vertical middle of the rings
 * @param scale - size factor
 * @param time - seconds
 * @param level - voice level from 0 to 1
 * @param palette - the colours
 */
function drawRings(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  level: number,
  palette: FlamePalette
) {
  for (let i = 0; i < 4; i += 1) {
    const progress = (time * 0.5 + i / 4) % 1
    c.strokeStyle = palette.glow
    c.globalAlpha = (1 - progress) * (0.12 + level * 0.5)
    c.lineWidth = 2 * scale
    c.beginPath()
    c.arc(x, y, (46 + progress * (120 + level * 80)) * scale, 0, Math.PI * 2)
    c.stroke()
  }
  c.globalAlpha = 1
}

/**
 * Draws the sparks: they rise from the flame, and while thinking they turn around it instead.
 *
 * @param c - the canvas context
 * @param x - horizontal middle
 * @param y - the base of the flame
 * @param scale - size factor
 * @param frame - time, level and phase
 * @param palette - the colours
 */
function drawSparks(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  frame: FlameFrame,
  palette: FlamePalette
) {
  const { time, level, phase } = frame
  c.fillStyle = palette.glow
  for (let i = 0; i < 16; i += 1) {
    const age = ((time * 30 + i * 17) % 120) / 120
    const angle = i * 2.4 + time * (phase === 'thinking' ? 1.4 : 0.6)
    const reach = (30 + age * 120 + level * 44) * scale
    c.globalAlpha = 0.55 * (1 - age)
    c.beginPath()
    const sx = x + Math.cos(angle) * reach * 0.7
    const sy =
      phase === 'thinking'
        ? y - 36 * scale + Math.sin(angle) * reach * 0.5
        : y - 30 * scale - Math.abs(Math.sin(angle)) * reach
    c.arc(sx, sy, 2.2 * scale, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
}

/**
 * Draws one frame, clearing the canvas first.
 *
 * @param c - the canvas context
 * @param width - canvas width in CSS pixels
 * @param height - canvas height in CSS pixels
 * @param scale - size factor: 1 full screen, about 0.25 in the small ball
 * @param frame - time, level and phase
 * @param palette - the colours
 */
export function drawTalkFlame(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  frame: FlameFrame,
  palette: FlamePalette
): void {
  c.clearRect(0, 0, width, height)
  const x = width / 2
  const y = height / 2 + 28 * scale
  const { time, phase, calm } = frame
  // Thinking is a slow breath; calm is the same breath whatever the voice does.
  const level = calm
    ? 0.12 + 0.06 * Math.sin(time * 1.4)
    : phase === 'thinking'
      ? 0.1 + 0.05 * Math.sin(time * 2.2)
      : frame.level
  if (!calm) drawRings(c, x, y - 30 * scale, scale, time, level, palette)
  c.fillStyle = palette.wax
  c.fillRect(x - 14 * scale, y + 4 * scale, 28 * scale, 52 * scale)
  drawFlame(c, x, y + 4 * scale, scale, level, time, palette)
  if (!calm) drawSparks(c, x, y, scale, { ...frame, level }, palette)
}
