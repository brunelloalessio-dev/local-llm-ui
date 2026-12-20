import { PictureInPicture2, Square } from 'lucide-react'
import { useEffect } from 'react'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { Hint } from '../common/Hint'
import { TalkCanvas } from './TalkCanvas'
import { useTalk } from './useTalk'
import { useTalkBall } from './useTalkBall'

/**
 * «Parla con Fioca» full screen: a candle that follows the voice, what is being heard or done, and one big
 * button that stops everything. Esc stops too. The loop runs as long as this is open.
 *
 * @param props.onClose called when the user stops it
 * @returns the full screen sheet
 */
export function TalkScreen({ onClose }: { onClose: () => void }) {
  const { talk } = useLanguage().testi
  const { phase, heard, problem, level, phaseRef } = useTalk()
  useTalkBall(level, phaseRef, onClose)
  // The title says what is going on, also for screen readers (it is a live region).
  const status = problem || { listening: talk.listening, thinking: talk.thinking, speaking: talk.speaking }[phase]
  useEffect(() => {
    document.title = `${talk.screen} · ${status}`
  }, [talk.screen, status])
  return (
    <Modal label={talk.screen} onClose={onClose}>
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface text-white">
        <div className="relative min-h-0 w-full flex-1">
          <TalkCanvas level={level} phase={phaseRef} scale={1.3} />
        </div>
        <p role="status" aria-live="polite" className={`text-2xl ${problem ? 'text-red-300' : ''}`}>
          {status}
        </p>
        <p className="mt-2 min-h-12 max-w-xl px-6 text-center text-ui text-white/70">
          {phase === 'listening' ? heard : ''}
        </p>
        <div className="mb-10 mt-4 flex items-center gap-2">
          {window.lume.kind !== 'remote' && (
            <Hint text={talk.backgroundHelp}>
              <button
                type="button"
                onClick={() => window.lume.talk.background()}
                className="btn btn-outline btn-lg gap-2"
              >
                <PictureInPicture2 size={16} strokeWidth={1.75} /> {talk.background}
              </button>
            </Hint>
          )}
          <Hint text={talk.stopHelp}>
            <button type="button" onClick={onClose} className="btn btn-solid btn-lg gap-2" aria-label={talk.stop}>
              <Square size={16} strokeWidth={1.75} /> {talk.stop}
            </button>
          </Hint>
        </div>
      </div>
    </Modal>
  )
}
