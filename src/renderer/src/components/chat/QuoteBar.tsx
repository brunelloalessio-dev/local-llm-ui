import { useOpenChat } from './conversation'
import { useQuote } from './useQuote'

/**
 * The passage selected in an answer, with the buttons that ask about it.
 *
 * @returns the row, or null when nothing is selected
 */
export function QuoteBar() {
  const { busy } = useOpenChat()
  const { quote, translateQuote, askAboutQuote } = useQuote()
  if (!quote) return null
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
      <p className="min-w-0 flex-1 truncate text-xs text-white/55">«{quote}»</p>
      <button
        type="button"
        disabled={busy}
        onClick={translateQuote}
        className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 disabled:opacity-40"
      >
        Traduci
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={askAboutQuote}
        className="tono shrink-0 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
      >
        Chiedi su questo
      </button>
    </div>
  )
}
