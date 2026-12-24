import { AudioLines } from 'lucide-react'
import { useLanguage } from '../../language'

/**
 * «Interrogami a voce», under a card. Only where Fioca has ears of its own: those of the Mac, which work without network.
 *
 * @param props.onClick starts the round by voice
 * @returns the button under a line, or nothing on Windows and in the browser
 */
export function AloudButton({ onClick }: { onClick: () => void }) {
  const { voice } = useLanguage().testi.study
  if (!window.lume.voice) return null
  return (
    <div className="mt-4 border-t border-white/10 pt-3">
      <button type="button" className="btn btn-ghost -ml-3.5 gap-2" onClick={onClick}>
        <AudioLines size={16} strokeWidth={1.75} aria-hidden="true" /> {voice.title}
      </button>
    </div>
  )
}
