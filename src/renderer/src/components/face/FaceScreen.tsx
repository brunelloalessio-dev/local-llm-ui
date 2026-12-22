import { useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { isWideScreen } from '../../app/useWideScreen'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { Modal } from '../common/Modal'
import { FaceHalf } from './FaceHalf'
import { showFace } from './faceStore'
import { useFaceTalk } from './useFaceTalk'

/**
 * The translator for two (proposal A of 22/12/2026) on the whole screen: two halves, one in front of the other. With
 * the phone lying on a table the far half is upside down, for whoever sits there; on a computer it starts upright, and
 * a button turns it. Closing throws everything away.
 *
 * ! The class sheet-panel tells the chat that something is open, so its find shortcut stays off.
 *
 * @returns the screen
 */
export function FaceScreen() {
  const words = useLanguage().testi.face
  const talk = useFaceTalk()
  const [turned, setTurned] = useState(() => !isWideScreen())
  const close = () => showFace(false)
  return (
    <Modal label={words.title} onClose={close}>
      <div className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pb-[env(safe-area-inset-bottom)] pt-[max(env(safe-area-inset-top),0.5rem)] md:pt-10">
        <div className={`flex min-h-0 flex-1 flex-col bg-raised ${turned ? 'rotate-180' : ''}`}>
          <FaceHalf side={1} talk={talk} />
        </div>
        <div className="flex items-center gap-2 border-y border-white/10 px-3 py-1">
          <Hint text={words.turn}>
            <button
              type="button"
              className="btn-icon"
              aria-label={words.turn}
              aria-pressed={turned}
              onClick={() => setTurned(!turned)}
            >
              <RotateCcw size={16} />
            </button>
          </Hint>
          <p className="min-w-0 flex-1 text-center text-xs text-white/70">{words.note}</p>
          <Hint text={words.close} keys="Esc">
            <button type="button" className="btn-icon" aria-label={words.close} onClick={close}>
              <X size={18} />
            </button>
          </Hint>
        </div>
        <FaceHalf side={0} talk={talk} />
      </div>
    </Modal>
  )
}
