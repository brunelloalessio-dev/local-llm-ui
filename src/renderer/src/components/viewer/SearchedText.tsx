import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findAll } from '../../../../shared/findText'
import { FIND_MATCHES_MAX } from '../../../../shared/limits'
import { markFound, useFindHere } from './useDocumentFind'

/** Every match in the text drawn inside an element. */
function rangesIn(root: Element, query: string): Range[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const out: Range[] = []
  for (let node = walker.nextNode(); node && out.length < FIND_MATCHES_MAX; node = walker.nextNode()) {
    for (const { start, end } of findAll(node.textContent ?? '', query, FIND_MATCHES_MAX - out.length)) {
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, end)
      out.push(range)
    }
  }
  return out
}

/**
 * The text of a document, where the words of the find bar are coloured and the one shown is brought into view.
 *
 * @param props.children the text, as it is drawn
 * @returns the text in a box of its own
 */
export function SearchedText({ children }: { children: ReactNode }) {
  const { query, current, setTotal } = useFindHere()
  const box = useRef<HTMLDivElement>(null)
  const [ranges, setRanges] = useState<Range[]>([])

  useEffect(() => {
    const found = query && box.current ? rangesIn(box.current, query) : []
    setRanges(found)
    setTotal(found.length)
  }, [query, setTotal])

  useEffect(() => {
    const now = ranges[current]
    markFound(ranges, now)
    // ! The whole text may be one paragraph: it is the match that is brought into view, not its element.
    const scroller = box.current?.closest('.overflow-y-auto')
    if (now && scroller) {
      const { top, height } = scroller.getBoundingClientRect()
      const at = now.getBoundingClientRect().top - top
      if (at < 40 || at > height - 60) scroller.scrollBy({ top: at - height / 3 })
    }
    return () => markFound([])
  }, [ranges, current])

  return <div ref={box}>{children}</div>
}
