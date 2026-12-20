import { useEffect, useRef, type RefObject } from 'react'
import type { TalkPhase } from '../../../../shared/voiceTalk'
import { drawTalkFlame, readPalette } from './talkFlame'

/**
 * The animated candle of «Parla con Fioca». It reads the level and the phase at every frame, so the
 * voice moves it without rendering React again.
 *
 * @param props.level the voice level, from 0 to 1, updated by whoever listens
 * @param props.phase what Fioca is doing, in a ref for the same reason
 * @param props.scale size factor: 1 full screen, a quarter for the small ball
 * @returns a decorative canvas that fills its parent
 */
export function TalkCanvas({
  level,
  phase,
  scale
}: {
  level: RefObject<number>
  phase: RefObject<TalkPhase>
  scale: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const palette = readPalette()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const started = performance.now()
    let frame = 0
    /** Fits the canvas to its box and to the sharpness of the screen. */
    const fit = () => {
      const ratio = window.devicePixelRatio || 1
      const { width, height } = canvas.getBoundingClientRect()
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)
    /** Draws a frame and asks for the next. */
    const tick = (now: number) => {
      const { width, height } = canvas.getBoundingClientRect()
      const frameData = { time: (now - started) / 1000, level: level.current, phase: phase.current, calm }
      drawTalkFlame(context, width, height, scale, frameData, palette)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [level, phase, scale])
  return <canvas ref={ref} aria-hidden="true" className="h-full w-full" />
}
