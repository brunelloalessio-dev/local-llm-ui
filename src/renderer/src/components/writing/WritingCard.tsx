import type { WritingOnMessage } from '../../../../shared/writing'
import { useLanguage } from '../../language'
import { openWriting } from './writingStore'

/**
 * Under an answer that proposed changes to a text: how many, and the button that opens it.
 *
 * @param props.writing the text and how many changes
 * @returns the card
 */
export function WritingCard({ writing }: { writing: WritingOnMessage }) {
  const words = useLanguage().testi.writing
  return (
    <div className="answer-card mt-3 flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{writing.name}</span>
        <span className="block text-xs text-white/70">{words.card(writing.changes ?? 0)}</span>
      </div>
      <button type="button" onClick={() => openWriting(writing.id)} className="btn btn-outline shrink-0">
        {words.open}
      </button>
    </div>
  )
}
