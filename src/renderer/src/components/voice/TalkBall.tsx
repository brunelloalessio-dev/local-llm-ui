import { AppWindow, Square } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { TalkPhase } from '../../../../shared/voiceTalk'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { TalkCanvas } from './TalkCanvas'

/**
 * The page of the small ball: the candle of «Parla con Fioca» in a window above the others. It shows what
 * the big window sends, can be dragged anywhere, and has two buttons: bring Fioca back, and stop.
 *
 * @returns the ball
 */
export function TalkBall() {
  const { companion } = useLanguage().testi.talk
  const level = useRef(0)
  const phase = useRef<TalkPhase>('listening')
  // The big window sends a level about thirty times a second: the ball eases towards it.
  const target = useRef(0)
  useEffect(() => {
    const off = window.lume.talk.onState((word, value) => {
      phase.current = word === 'thinking' || word === 'speaking' ? word : 'listening'
      target.current = value
    })
    const timer = window.setInterval(() => {
      level.current += (target.current - level.current) * 0.3
    }, 33)
    return () => {
      off()
      window.clearInterval(timer)
    }
  }, [])
  return (
    <div
      role="group"
      aria-label={companion.name}
      className="talk-ball relative h-screen w-screen overflow-hidden rounded-full bg-surface/90"
    >
      <TalkCanvas level={level} phase={phase} scale={0.34} />
      <div className="talk-ball-buttons absolute inset-x-0 bottom-3 flex justify-center gap-2">
        <Hint text={companion.open}>
          <button
            type="button"
            className="btn btn-outline btn-icon"
            aria-label={companion.open}
            onClick={() => window.lume.talk.back()}
          >
            <AppWindow size={16} strokeWidth={1.75} />
          </button>
        </Hint>
        <Hint text={companion.stop}>
          <button
            type="button"
            className="btn btn-solid btn-icon"
            aria-label={companion.stop}
            onClick={() => window.lume.talk.stop()}
          >
            <Square size={14} strokeWidth={1.75} />
          </button>
        </Hint>
      </div>
    </div>
  )
}
