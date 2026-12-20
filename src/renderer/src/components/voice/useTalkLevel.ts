import { useEffect, type MutableRefObject } from 'react'
import { speakingLevel, type TalkPhase } from '../../../../shared/voiceTalk'

/**
 * One frame loop that eases `level` towards what the phase asks for: the microphone or the words heard
 * while listening, a voice-like movement while speaking, a quiet breath while thinking.
 *
 * @param phase the phase now, in a ref
 * @param mic loudness of the microphone, 0 to 1
 * @param bump a push given by every new word heard; it fades by itself
 * @param level the eased level, read by the drawing
 */
export function useTalkLevel(
  phase: MutableRefObject<TalkPhase>,
  mic: MutableRefObject<number>,
  bump: MutableRefObject<number>,
  level: MutableRefObject<number>
): void {
  useEffect(() => {
    /** Eases the level. */
    const tick = () => {
      const now = performance.now()
      const target =
        phase.current === 'listening'
          ? Math.max(mic.current, bump.current)
          : phase.current === 'speaking'
            ? speakingLevel(now / 1000)
            : 0.08
      level.current += (target - level.current) * 0.25
      bump.current *= 0.9
    }
    // A timer and not an animation frame: a minimised window draws no frames, and the ball still needs the level.
    const timer = window.setInterval(tick, 33)
    return () => window.clearInterval(timer)
  }, [phase, mic, bump, level])
}
