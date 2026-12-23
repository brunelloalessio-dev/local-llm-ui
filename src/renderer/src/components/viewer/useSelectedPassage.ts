import { useEffect, useState } from 'react'
import { QUOTE_MAX } from '../../../../shared/limits'

/** A sentence selected in the document, with its page or chapter when the text has them. */
export type Passage = { text: string; page?: number; chapter?: number }

/**
 * The passage selected inside a `data-quotable` part of the viewer. ! It stays after the selection goes: typing the
 * question takes the cursor away from the words, and on a phone that drops them.
 *
 * @returns the passage, null when nothing was picked, and the way to drop it
 */
export function useSelectedPassage(): [Passage | null, () => void] {
  const [passage, setPassage] = useState<Passage | null>(null)

  useEffect(() => {
    // ! Not while the button is down: the bar takes room, the page would shrink under the pointer mid drag.
    let down = false
    /** Takes the selection when it is inside the document; anything else leaves the last one. */
    const update = () => {
      if (down) return
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) return
      const node = selection.getRangeAt(0).startContainer
      const from = node instanceof Element ? node : node.parentElement
      if (!from?.closest('[data-quotable]')) return
      const text = selection.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > QUOTE_MAX) return
      const at = from.closest<HTMLElement>('[data-page], [data-chapter]')?.dataset
      setPassage({
        text,
        ...(at?.page && { page: Number(at.page) }),
        ...(at?.chapter && { chapter: Number(at.chapter) })
      })
    }
    const press = () => void (down = true)
    const release = () => {
      down = false
      update()
    }
    document.addEventListener('selectionchange', update)
    document.addEventListener('pointerdown', press, true)
    document.addEventListener('pointerup', release, true)
    document.addEventListener('pointercancel', release, true)
    return () => {
      document.removeEventListener('selectionchange', update)
      document.removeEventListener('pointerdown', press, true)
      document.removeEventListener('pointerup', release, true)
      document.removeEventListener('pointercancel', release, true)
    }
  }, [])

  return [passage, () => setPassage(null)]
}
