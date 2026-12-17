import { pastedLink } from '../../../../shared/pastedLink'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'
import { useCanSend } from './useCanSend'

/**
 * Two buttons above the message box when it holds only a pasted web address: «Summarise» and «Key
 * points». A click sends the request with the link. Only with Web on in this chat; the Web rules stay
 * as they are, because the question goes out like any typed one. No props.
 *
 * @returns the buttons, or nothing
 */
export function LinkActionChips() {
  const words = useLanguage().testi.casella.linkAction
  const { draft, onSend } = useMessageBox()
  const { conversation } = useOpenChat()
  const canSend = useCanSend()
  const link = pastedLink(draft)
  if (!link || !conversation?.webSearch) return null
  return (
    <div className="flex flex-wrap gap-2 px-3 pt-2">
      {[words.summary, words.keyPoints].map((action) => (
        <button
          key={action.button}
          type="button"
          disabled={!canSend}
          onClick={() => onSend(action.request(link))}
          className="btn btn-outline disabled:opacity-50"
        >
          {action.button}
        </button>
      ))}
    </div>
  )
}
