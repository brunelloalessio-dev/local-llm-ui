import { documentActionOf } from '../../../../shared/documentAction'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'

/**
 * The button under an attached document that writes and sends the usual request about it: add up a
 * receipt, find the dates of a contract, say what a letter asks. Only with one document and an empty box.
 *
 * @returns the button, or nothing. No props.
 */
export function DocumentActionChip() {
  const { casella: labels } = useLanguage().testi
  const { draft, documents, onSend } = useMessageBox()
  const [first] = documents
  const action = first && documents.length === 1 ? documentActionOf(first.nome, first.testo) : null
  if (!action || draft.trim()) return null
  const words = labels.documentAction[action]
  return (
    <div className="px-3 pt-2">
      <button type="button" onClick={() => onSend(words.request)} className="btn btn-outline">
        {words.button}
      </button>
    </div>
  )
}
