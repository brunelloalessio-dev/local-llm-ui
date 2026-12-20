import { useEffect, useRef, useState } from 'react'
import { QUOTE_MAX } from '../../../../shared/limits'
import { useChatCommands, useOpenChat } from './conversation'
import type { SelectedPassage } from './usePassageRedo'
import { useLanguage } from '../../language'
import { useOnChange } from '../common/useOnChange'

/**
 * The passage selected in an answer, and the two questions that can be asked about it.
 *
 * @returns the quote, empty if none, and the actions that send it
 */
export function useQuote() {
  const { conversation, busy } = useOpenChat()
  const { onQuote } = useChatCommands()
  const [quote, setQuote] = useState('')
  // Where the quote is: which answer (empty for an earlier version on screen) and its range on the page.
  const place = useRef<{ messageId: string; range: Range } | null>(null)
  const labels = useLanguage().testi.chat
  const chatId = conversation?.id || ''

  useOnChange(chatId, () => setQuote(''))

  // A selection inside the text of an answer becomes a quote to ask about.
  useEffect(() => {
    /** Reads the current selection: too short, too long or outside an answer clears the quote. */
    const update = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setQuote('')
        return
      }
      const text = sel.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > QUOTE_MAX) {
        setQuote('')
        return
      }
      const node = sel.getRangeAt(0).commonAncestorContainer
      const el = node instanceof Element ? node : node.parentElement
      const answer = el?.closest('[data-risposta] .markdown')?.closest('[data-risposta]')
      if (!answer) {
        setQuote('')
        return
      }
      place.current = { messageId: answer.getAttribute('data-risposta') || '', range: sel.getRangeAt(0).cloneRange() }
      setQuote(text)
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  /**
   * Sends a request about the selected passage and drops the selection.
   *
   * @param request what to ask, before the quoted passage
   * @param passage the passage; the one selected now if not given
   */
  function send(request: string, passage = quote) {
    if (!passage || busy) return
    const text = `${request}\n\n> ${passage}`
    window.getSelection()?.removeAllRanges()
    setQuote('')
    onQuote(text)
  }

  return {
    quote,
    /** Asks to explain the passage. */
    askAboutQuote: () => send(labels.explainRequest),
    /** Asks to translate it, to or from the language of the screen. */
    translateQuote: () => send(labels.translateRequest),
    /**
     * Asks to write only that passage again, in a new message.
     *
     * @param passage the passage, when it was already taken from the bar
     */
    redoQuote: (passage?: string) => send(labels.redoRequest, passage),
    /**
     * Takes the selected passage away from the bar, to redo it in place.
     *
     * @returns the passage and where it is, or null if nothing is selected or the chat is busy
     */
    takePassage: (): SelectedPassage | null => {
      if (!quote || busy || !place.current) return null
      const taken = { text: quote, ...place.current }
      window.getSelection()?.removeAllRanges()
      setQuote('')
      return taken
    }
  }
}
