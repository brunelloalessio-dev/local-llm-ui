import { useEffect, useState } from 'react'
import { useChatCommands, useOpenChat } from './conversation'

/**
 * The passage selected in an answer, and the two questions that can be asked about it.
 *
 * @returns the quote, empty if none, and the actions that send it
 */
export function useQuote() {
  const { conversation, busy } = useOpenChat()
  const { onQuote } = useChatCommands()
  const [quote, setQuote] = useState('')
  const chatId = conversation?.id || ''

  useEffect(() => {
    setQuote('')
  }, [chatId])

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
      if (text.length < 2 || text.length > 700) {
        setQuote('')
        return
      }
      const node = sel.getRangeAt(0).commonAncestorContainer
      const el = node instanceof Element ? node : node.parentElement
      if (!el?.closest('[data-risposta] .markdown')) {
        setQuote('')
        return
      }
      setQuote(text)
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  /**
   * Sends a request about the selected passage and drops the selection.
   *
   * @param request what to ask, before the quoted passage
   */
  function send(request: string) {
    if (!quote || busy) return
    const text = `${request}\n\n> ${quote}`
    window.getSelection()?.removeAllRanges()
    setQuote('')
    onQuote(text)
  }

  return {
    quote,
    /** Asks to explain the passage. */
    askAboutQuote: () => send('Spiegami questo passaggio, restando su quello che dice:'),
    /** Asks to translate it, to or from Italian. */
    translateQuote: () =>
      send(
        "Traduci questo passaggio. Se è in italiano, traducilo in inglese. Se è in un'altra lingua, traducilo in italiano. Resta fedele al testo:"
      )
  }
}
