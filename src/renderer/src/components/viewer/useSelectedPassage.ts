import { useEffect, useState } from 'react'
import { QUOTE_MAX } from '../../../../shared/limits'
import { bare } from '../../../../shared/listen'
import { joinLines, partsOfPage, type SeenBox } from '../../../../shared/pdfMarks'

/**
 * A sentence selected in the document, with its page or chapter when the text has them. `boxes` are its lines on the
 * page of a PDF that can be marked; `before` counts the letters that come first in its page, chapter or text.
 */
export type Passage = { text: string; page?: number; chapter?: number; before: number; boxes?: SeenBox[] }

/**
 * The lines a selection covers on the page of a PDF.
 *
 * @param selected - the selection
 * @param sheet - the words of the page
 * @returns the lines, as parts of the page
 */
function linesOn(selected: Range, sheet: Element): SeenBox[] {
  const range = selected.cloneRange()
  // A drag that ends below the page takes the words up to the last one, not the buttons under it.
  if (!sheet.contains(range.endContainer)) range.setEnd(sheet, sheet.childNodes.length)
  return partsOfPage(joinLines([...range.getClientRects()]), sheet.getBoundingClientRect())
}

/**
 * The words of a selection on the page of a PDF. ! The browser forgets the end of a line there: «sei mesi» and «di
 * preavviso» on two lines would become «sei mesidi preavviso».
 */
function wordsOn(selected: Range): string {
  const copy = selected.cloneContents()
  for (const end of copy.querySelectorAll('br')) end.replaceWith(' ')
  return copy.textContent ?? ''
}

/** How many letters come before a selection in its part of the document, spaces left out. */
function lettersBefore(selected: Range, from: Element): number {
  const part = from.closest('.pdf-words, [data-part]')
  if (!part) return 0
  const range = document.createRange()
  range.setStart(part, 0)
  range.setEnd(selected.startContainer, selected.startOffset)
  return bare(range.toString()).length
}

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
      const range = selection.getRangeAt(0)
      const node = range.startContainer
      const from = node instanceof Element ? node : node.parentElement
      if (!from?.closest('[data-quotable]')) return
      const text = (from.closest('.pdf-words') ? wordsOn(range) : selection.toString()).replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > QUOTE_MAX) return
      const at = from.closest<HTMLElement>('[data-page], [data-chapter]')?.dataset
      const sheet = from.closest('.pdf-words[data-markable]')
      const boxes = sheet && linesOn(range, sheet)
      setPassage({
        text,
        before: lettersBefore(range, from),
        ...(boxes?.length && { boxes }),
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

  return [
    passage,
    () => {
      // ! The words let go too: the next click would find them still selected, and take them again.
      window.getSelection()?.removeAllRanges()
      setPassage(null)
    }
  ]
}
