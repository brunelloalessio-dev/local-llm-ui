import { useEffect, useRef, type RefObject } from 'react'
import type { TalkPhase } from '../../../../shared/voiceTalk'

/**
 * Keeps the small ball informed while the voice conversation is open (only in the computer's window):
 * sends the phase and the level thirty times a second, obeys «Stop» pressed on the ball, and tells the
 * computer when the conversation ends so the ball goes away.
 *
 * @param level the voice level, from 0 to 1
 * @param phase what Fioca is doing
 * @param onStop closes the conversation
 */
export function useTalkBall(level: RefObject<number>, phase: RefObject<TalkPhase>, onStop: () => void): void {
  // Read from a ref: a new function at every render must not restart the effect, which would tell the
  // computer that the conversation ended.
  const stop = useRef(onStop)
  useEffect(() => {
    stop.current = onStop
  })
  useEffect(() => {
    if (window.lume.kind === 'remote') return
    const timer = window.setInterval(() => window.lume.talk.state(phase.current, level.current), 33)
    const off = window.lume.onCommand((command) => {
      if (command === 'talk-stop') stop.current()
    })
    return () => {
      window.clearInterval(timer)
      off()
      window.lume.talk.ended()
    }
  }, [level, phase])
}
