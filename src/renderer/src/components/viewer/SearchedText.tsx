import { useEffect, useRef, useState, type ReactNode } from 'react'
import { findAll } from '../../../../shared/findText'
import { FIND_MATCHES_MAX } from '../../../../shared/limits'
import { markFound, useFindHere } from './useDocumentFind'

/** The nodes of text of an element, those of the same paragraph together: a sentence of a meeting is a node of its own. */
function paragraphsIn(root: Element): Text[][] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const out: Text[][] = []
  let block: Element | null | undefined
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const own = node.parentElement?.closest('p, h3')
    if (out.length && own === block) out[out.length - 1].push(node)
    else out.push([node])
    block = own
  }
  return out
}

/** Every match in the text drawn inside an element, also across two nodes. */
function rangesIn(root: Element, query: string): Range[] {
  const out: Range[] = []
  for (const nodes of paragraphsIn(root)) {
    const starts: number[] = []
    let text = ''
    for (const node of nodes) {
      starts.push(text.length)
      text += node.data
    }
    // The matches come in order, so the search for their node goes only forward.
    let first = 0
    for (const { start, end } of findAll(text, query, FIND_MATCHES_MAX - out.length)) {
      while (starts[first + 1] <= start) first += 1
      let last = first
      while (starts[last + 1] < end) last += 1
      const range = document.createRange()
      range.setStart(nodes[first], start - starts[first])
      range.setEnd(nodes[last], end - starts[last])
      out.push(range)
    }
    if (out.length >= FIND_MATCHES_MAX) break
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
