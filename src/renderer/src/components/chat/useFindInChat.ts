import { createContext, useEffect, useState } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import { useOpenChat, useProvided } from './conversation'
import { useOnChange } from '../common/useOnChange'

/**
 * Find in the open chat: the field, the matching messages and the current one, which it brings into view.
 * ⌘F or Ctrl+F opens it, and another chat starts clean.
 *
 * @param initialSearch text to look for as soon as the chat opens
 * @returns the state of the search and how to change it
 */
export function useFindInChat(initialSearch: string | undefined) {
  const { conversation } = useOpenChat()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [cursor, setCursor] = useState(0)
  const chatId = conversation?.id || ''
  const empty = !conversation || conversation.messages.length === 0
  const query = text.trim().toLocaleLowerCase('it')
  // Messages that match: their text, the names of their documents and their older versions.
  const matches = !query
    ? []
    : (conversation?.messages ?? []).flatMap((message, index) => {
        const names = attachmentsOf(message)
          .map((doc) => doc.nome)
          .join('\n')
        const older = (message.versioni || []).map((version) => version.content).join('\n')
        const searched = `${message.content}\n${names}\n${older}`.toLocaleLowerCase('it')
        return searched.includes(query) ? [index] : []
      })
  const currentMatch = matches.length ? matches[Math.min(cursor, matches.length - 1)] : -1

  useOnChange(JSON.stringify([chatId, initialSearch]), () => {
    setText(initialSearch || '')
    setOpen(Boolean(initialSearch))
    setCursor(0)
  })

  // ⌘F on the Mac, Ctrl+F elsewhere. On the Mac Ctrl+F stays with the cursor.
  useEffect(() => {
    if (empty) return
    const mac = /Mac|iPhone|iPad/.test(navigator.platform)
    /**
     * Opens the find field on the shortcut, unless a sheet is open.
     *
     * @param event the key pressed
     */
    const onKey = (event: KeyboardEvent) => {
      const command = mac ? event.metaKey : event.ctrlKey
      if (!command || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'f') return
      if (document.querySelector('.sheet-panel, .palette-panel')) return
      event.preventDefault()
      setOpen(true)
      requestAnimationFrame(() => {
        // There are two bars, for computer and phone: take the visible one.
        const field = [...document.querySelectorAll<HTMLInputElement>('[data-trova]')].find((el) => el.offsetParent)
        field?.focus()
        field?.select()
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [empty])

  useOnChange(query, () => setCursor(0))

  useEffect(() => {
    if (currentMatch < 0) return
    const id = conversation?.messages[currentMatch]?.id
    if (!id) return
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [currentMatch, conversation?.messages, query])

  return {
    open,
    setOpen,
    text,
    setText,
    /** The searched text, trimmed and lower case. */
    query,
    total: matches.length,
    /** Number of the current match, counted from 1; 0 when there is none. */
    position: matches.length ? Math.min(cursor, matches.length - 1) + 1 : 0,
    /** Index of the message holding the current match, or -1. */
    currentMatch,
    /**
     * Moves among the matches, wrapping around at both ends.
     *
     * @param direction -1 for the previous one, 1 for the next
     */
    goTo(direction: number) {
      if (!matches.length) return
      setCursor((index) => (index + direction + matches.length) % matches.length)
    },
    /** Closes the field and forgets the text. */
    close() {
      setOpen(false)
      setText('')
    }
  }
}

export const FindContext = createContext<ReturnType<typeof useFindInChat> | null>(null)

/** @returns the search of the chat around this component */
export const useFind = () => useProvided(FindContext)
