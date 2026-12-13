import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { droppedPages, namesPage } from '../../../../shared/retention'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/** Where the chats that chose to go on are remembered, so the warning stays quiet after a restart. */
const SKIPPED_KEY = 'lume-memory-notice-skipped'

/**
 * Chats whose warning was already answered.
 *
 * @returns the ids saved before, or none
 */
function savedSkipped(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SKIPPED_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/**
 * A warning above the message box: shown only while the message being written is about a page (it
 * says so, or names it) and the model no longer has the text of a page it read before, so it could make the answer up. It offers to
 * read the page again (only with web search on) or to go on anyway. No props: it reads the open
 * chat and the draft.
 *
 * @returns the warning, or nothing
 */
export function MemoryNotice() {
  const labels = useLanguage().testi.casella
  const { conversation } = useOpenChat()
  const { draft, onDraft } = useMessageBox()
  // Remembers, per chat, the ones where the person already answered: asked to read again or chose to go on.
  const [skipped, setSkipped] = useState<string[]>(savedSkipped)
  const pages = conversation ? droppedPages(conversation.transcript) : []
  if (
    !conversation ||
    !draft.trim() ||
    pages.length === 0 ||
    !namesPage(draft, pages) ||
    skipped.includes(conversation.id)
  )
    return null

  /** Hides the warning for this chat, for good. */
  const answered = () => {
    const next = [...skipped, conversation.id].slice(-200)
    setSkipped(next)
    try {
      localStorage.setItem(SKIPPED_KEY, JSON.stringify(next))
    } catch {
      // Storage full or blocked: it stays hidden until the next start.
    }
  }

  return (
    <div
      role="status"
      className="mx-1 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200"
    >
      <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{pages.length === 1 ? labels.paginaPersa : labels.paginePerse}</span>
      {conversation.webSearch && (
        <button
          type="button"
          className="min-h-9 py-1 text-sm rounded-full bg-white/10 px-2.5 text-white"
          onClick={() => {
            onDraft(`${labels.chiediRilettura(pages.join('; '))} ${draft}`)
            answered()
          }}
        >
          {pages.length === 1 ? labels.rileggi : labels.rileggiTutte}
        </button>
      )}
      <button type="button" className="min-h-9 py-1 text-sm rounded-full px-2.5 text-amber-100/80" onClick={answered}>
        {labels.vaBene}
      </button>
    </div>
  )
}
