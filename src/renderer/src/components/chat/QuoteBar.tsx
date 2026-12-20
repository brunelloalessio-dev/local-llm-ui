import { useOpenChat } from './conversation'
import { useQuote } from './useQuote'
import { useLanguage } from '../../language'

/**
 * The passage selected in an answer, with the buttons that ask about it.
 *
 * @returns the row, or null when nothing is selected
 */
export function QuoteBar() {
  const { busy } = useOpenChat()
  const { quote, translateQuote, redoQuote, askAboutQuote } = useQuote()
  const labels = useLanguage().testi.chat
  if (!quote) return null
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
      <p className="min-w-0 flex-1 truncate text-xs text-white/70">«{quote}»</p>
      <button
        type="button"
        disabled={busy}
        onClick={redoQuote}
        className="btn btn-outline shrink-0 disabled:opacity-40"
      >
        {labels.redo}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={translateQuote}
        className="min-h-9 py-1 shrink-0 rounded-full border border-white/20 px-3 text-sm text-white disabled:opacity-40"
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
