import { ArrowUp, Square } from 'lucide-react'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useCanSend } from './useCanSend'

/**
 * The round button at the end of the composer: sends, or stops the answer while the model works.
 *
 * @param props.onSubmit sends the message
 * @returns the button
 */
export function SendButton({ onSubmit }: { onSubmit: () => void }) {
  const { casella: labels } = useLanguage().testi
  const { busy } = useOpenChat()
  const { onStop } = useMessageBox()
  const canSend = useCanSend()
  return busy ? (
    <button
      type="button"
      onClick={onStop}
      aria-label={labels.interrompi}
      className="tono press flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
    >
      <Square size={12} fill="currentColor" strokeWidth={0} />
    </button>
  ) : (
    <button
      type="button"
      onClick={onSubmit}
      disabled={!canSend}
      aria-label={labels.invia}
      className="tono press flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:bg-white/15 disabled:text-white/35"
    >
      <ArrowUp size={18} strokeWidth={2.25} />
    </button>
  )
}
