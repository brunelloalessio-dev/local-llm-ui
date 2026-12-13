import { Mic } from 'lucide-react'
import { dictationState } from '../../dictation'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { flagLook } from './flagLook'
import { Hint } from '../common/Hint'

/**
 * The microphone button.
 *
 * @param props.listening whether dictation is on
 * @param props.onToggle starts or stops it
 * @returns the button with its tooltip
 */
export function DictationButton({ listening, onToggle }: { listening: boolean; onToggle: () => void }) {
  const { casella: labels } = useLanguage().testi
  const { busy } = useOpenChat()
  // Where dictation can never work, a button that does nothing would only confuse.
  if (dictationState() === 'none') return null
  const text = listening ? labels.ferma : labels.detta
  return (
    <Hint text={text.aiuto}>
      <button {...flagLook(listening, true)} aria-label={text.nome} disabled={busy} onClick={onToggle}>
        <Mic size={16} strokeWidth={1.75} />
      </button>
    </Hint>
  )
}
