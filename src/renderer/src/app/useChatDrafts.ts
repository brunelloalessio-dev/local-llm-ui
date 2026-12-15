import { useEffect, useRef } from 'react'
import { draftOf, keepDraft } from '../chatDrafts'
import { useLatest } from './useLatest'
import type { useComposer } from './useComposer'

/**
 * Gives each chat its own unsent text: every change of the message box is kept for the chat on screen,
 * and opening another chat puts back the text left there. The text kept stays after closing Fioca.
 *
 * @param composer - the message box
 * @param activeId - the chat on screen, null when none
 * @param keep - false for a temporary chat: its text is never written down
 */
export function useChatDrafts(composer: ReturnType<typeof useComposer>, activeId: string | null, keep: boolean): void {
  const shown = useRef<string | null>(null)
  const keeping = useLatest(keep)
  const { draft, setDraft } = composer
  useEffect(() => {
    const previous = shown.current
    if (previous === activeId) return
    shown.current = activeId
    if (!activeId) return
    const saved = keep ? draftOf(activeId) : ''
    if (saved) setDraft(saved)
    // ! Only the text left by the chat just closed goes away: a text written in by a first try or a
    // ! prompt, just before the new chat opened, stays in the box.
    else if (previous && draft === draftOf(previous)) setDraft('')
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only when the chat on screen changes
  }, [activeId])
  useEffect(() => {
    // * A temporary chat leaves nothing behind, not even its unsent text.
    if (shown.current && keeping.current) keepDraft(shown.current, draft)
  }, [draft, keeping])
}
