// Find in the open document: what is looked for, how many times it is there and which one is shown.
// The viewer that draws the document counts the matches (`useTextFind`, `usePdfFind`).
import { createContext, useDeferredValue, useEffect, useState } from 'react'
import { useLanguage } from '../../language'
import type { FindField } from '../common/findField'
import { focusFindField, isFindShortcut } from '../common/findField'
import { useProvided } from '../chat/conversation'

/** The marks on the matches, and on the one shown. Styled in `overlays.css`. */
const FOUND = 'document-found'
const FOUND_NOW = 'document-found-now'

/**
 * The search of one document. ⌘F or Ctrl+F opens it; Escape closes the search alone, and the document stays open.
 *
 * @param words - searched from the start
 * @returns the find field, and what the viewer of the document reads and says
 */
export function useDocumentFind(words = '') {
  const [open, setOpen] = useState(words !== '')
  const [text, setText] = useState(words)
  const [cursor, setCursor] = useState(0)
  const [total, setTotal] = useState<number | null>(0)
  const label = useLanguage().testi.chat.viewer.find
  // The field never waits for a long document.
  const query = useDeferredValue(open ? text.trim() : '')

  useEffect(() => {
    /** The shortcut, and Escape while the field is open. */
    const onKey = (event: KeyboardEvent) => {
      if (isFindShortcut(event)) {
        event.preventDefault()
        setOpen(true)
        focusFindField(document.querySelector('.sheet-panel [data-find-row]')?.parentElement ?? document)
      } else if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const field: FindField = {
    label,
    text,
    setText: (value) => {
      setText(value)
      setCursor(0)
    },
    total,
    position: total ? Math.min(cursor, total - 1) + 1 : 0,
    goTo: (direction) => total && setCursor((Math.min(cursor, total - 1) + direction + total) % total),
    close: () => setOpen(false)
  }
  return { open, setOpen, query, /** The match shown, from 0. */ current: field.position - 1, setTotal, field }
}

export const DocumentFindContext = createContext<ReturnType<typeof useDocumentFind> | null>(null)

/** @returns the search of the document around this component */
export const useFindHere = () => useProvided(DocumentFindContext)

/**
 * Colours the matches on the page without touching what React drew.
 *
 * @param ranges - all of them; none takes the colour away
 * @param now - the one shown
 */
export function markFound(ranges: Range[], now?: Range): void {
  // ! Safari before 17.2 has no registry: there the match is brought into view without its colour.
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return
  if (ranges.length) CSS.highlights.set(FOUND, new Highlight(...ranges))
  else CSS.highlights.delete(FOUND)
  const front = now && new Highlight(now)
  if (front) front.priority = 1
  if (front) CSS.highlights.set(FOUND_NOW, front)
  else CSS.highlights.delete(FOUND_NOW)
}
