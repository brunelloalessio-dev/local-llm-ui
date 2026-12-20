import { useOpenChat } from './conversation'
import { PassagePill } from './PassagePill'
import { usePassageRedo } from './usePassageRedo'
import { useQuote } from './useQuote'
import { useLanguage } from '../../language'

/**
 * The passage selected in an answer, with the buttons that ask about it; and, while a passage is
 * redone in place, the buttons that keep it or put the old one back.
 *
 * @returns the row, or null when nothing is selected
 */
export function QuoteBar() {
  const { busy } = useOpenChat()
  const { quote, translateQuote, redoQuote, askAboutQuote, takePassage } = useQuote()
  const passage = usePassageRedo()
  const labels = useLanguage().testi.chat
  /** Redoes the passage in place; where that cannot be, asks in a new message as before. */
  const redo = () => {
    const taken = takePassage()
    if (taken) void passage.start(taken, () => redoQuote(taken.text))
  }
  if (passage.phase) return <PassagePill phase={passage.phase} onUndo={passage.undo} onClose={passage.close} />
  if (!quote) return null
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
      <p className="min-w-0 flex-1 truncate text-xs text-white/70">«{quote}»</p>
      <button type="button" disabled={busy} onClick={redo} className="btn btn-outline shrink-0 disabled:opacity-40">
        {labels.redo}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={translateQuote}
        className="btn btn-outline shrink-0 disabled:opacity-40"
      >
        {labels.translate}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={askAboutQuote}
        className="min-h-9 py-1 tono shrink-0 rounded-full px-3 text-sm font-medium disabled:opacity-40"
      >
        {labels.askAbout}
      </button>
    </div>
  )
}
