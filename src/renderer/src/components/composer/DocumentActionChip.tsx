import { documentActionOf } from '../../../../shared/documentAction'
import { QUOTE_FIRMS_MAX } from '../../../../shared/limits'
import { looksLikeQuote } from '../../../../shared/quotes'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { useCanSend } from './useCanSend'

/**
 * The button under an attached document that writes and sends the usual request about it: add up a
 * receipt, find the dates of a contract, say what a letter asks. Only with one document, or two or three
 * quotes to compare, and an empty box.
 *
 * @returns the button, or nothing. No props.
 */
export function DocumentActionChip() {
  const { casella: labels } = useLanguage().testi
  const { draft, documents, onSend } = useMessageBox()
  const canSend = useCanSend()
  const [first] = documents
  const quotes = documents.length > 1 && documents.length <= QUOTE_FIRMS_MAX && documents.every(looksLikeQuote)
  const action =
    first && documents.length === 1 ? documentActionOf(first.nome, first.testo) : quotes ? ('quotes' as const) : null
  if (!action || draft.trim()) return null
  const words = labels.documentAction[action]
  return (
    <div className="px-3 pt-2">
      <button
        type="button"
        disabled={!canSend}
        onClick={() => onSend(words.request)}
        className="btn btn-outline disabled:opacity-50"
      >
        {words.button}
      </button>
    </div>
  )
}
