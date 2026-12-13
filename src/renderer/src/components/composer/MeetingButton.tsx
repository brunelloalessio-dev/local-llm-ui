import { AudioLines } from 'lucide-react'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { flagLook } from './flagLook'
import { Hint } from '../common/Hint'
import { useMeetingState } from './meetingState'

/**
 * The button that starts recording a meeting, beside the microphone. It exists only in the
 * computer's window, where the recording can be turned into text.
 *
 * No props: it reads the recording from the composer.
 *
 * @returns the button with its tooltip, or nothing where it cannot work
 */
export function MeetingButton() {
  const words = useLanguage().testi.meeting
  const { phase, start } = useMeetingState()
  const { busy } = useOpenChat()
  if (window.lume.kind === 'remote' || !window.lume.transcribeAudio || !navigator.mediaDevices) return null
  return (
    <Hint text={words.help}>
      <button
        {...flagLook(false, true)}
        aria-label={words.name}
        disabled={busy || phase !== 'idle'}
        onClick={() => void start()}
      >
        <AudioLines size={16} strokeWidth={1.75} />
      </button>
    </Hint>
  )
}
