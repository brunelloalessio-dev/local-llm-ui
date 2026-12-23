// The sentence the voice is on, lit on the page.
import { useEffect, type RefObject } from 'react'
import { bare, placeOfSentence, type Sentence } from '../../../../shared/listen'
import { useListeningHere } from './useListening'

/** The light on the sentence being read. Styled in `overlays.css`. */
const SPOKEN = 'document-spoken'

/** The range over a sentence, wherever its letters are among the nodes of the page; null when it is not there. */
function rangeOf(root: Element, sentence: Sentence): Range | null {
  const nodes: Text[] = []
  const starts: number[] = []
  let letters = ''
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    nodes.push(node)
    starts.push(letters.length)
    letters += bare(node.data)
  }
  const place = placeOfSentence(letters, sentence)
  if (!place) return null
  /** The node that holds a letter, and the letter's place in it, spaces counted again. */
  const at = (letter: number) => {
    const index = starts.findLastIndex((start) => start <= letter)
    const { data } = nodes[index]
    let offset = -1
    for (let left = letter - starts[index]; left >= 0; left -= 1) {
      offset += 1
      while (/\s/.test(data[offset] ?? '')) offset += 1
    }
    return { node: nodes[index], offset: Math.min(offset, data.length) }
  }
  const [first, last] = [at(place.start), at(place.end - 1)]
  const range = document.createRange()
  range.setStart(first.node, first.offset)
  range.setEnd(last.node, Math.min(last.offset + 1, last.node.data.length))
  return range
}

/** Lights a sentence, or puts the light out. ! Safari before 17.2 has no such light: there the voice goes on alone. */
function light(range: Range | null): void {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return
  if (range) CSS.highlights.set(SPOKEN, new Highlight(range))
  else CSS.highlights.delete(SPOKEN)
}

/**
 * Brings some words into view inside the text that scrolls, only when they are out of it or near its edge.
 *
 * @param range - the words
 * @param inside - an element of the text
 */
export function bringIntoView(range: Range, inside: Element | null): void {
  const scroller = inside?.closest('.overflow-y-auto')
  if (!scroller) return
  const { top, height } = scroller.getBoundingClientRect()
  const at = range.getBoundingClientRect().top - top
  if (at < 40 || at > height - 60) scroller.scrollBy({ top: at - height / 3 })
}

/** The sentence the voice is on, or undefined when the bar is closed. */
function useSpoken(): Sentence | undefined {
  const listening = useListeningHere()
  return listening?.open ? listening.sentences[listening.at] : undefined
}

/**
 * Lights the sentence in a text, and follows it. Each part of the text is marked with `data-part`.
 *
 * @param box - what holds the text
 */
export function useSpokenInText(box: RefObject<HTMLElement | null>): void {
  const sentence = useSpoken()
  useEffect(() => {
    const part = sentence && box.current?.querySelector(`[data-part="${sentence.part}"]`)
    const range = part ? rangeOf(part, sentence) : null
    light(range)
    if (range) bringIntoView(range, box.current)
    return () => light(null)
  }, [sentence, box])
}

/** The page of a PDF as the voice needs it: which one, how to turn it, and its words once they are laid. */
type SpokenPage = {
  page: number
  setPage: (page: number) => void
  layer: RefObject<HTMLElement | null>
  ready: boolean
}

/**
 * Lights the sentence on the page of a PDF, and turns the page with the voice. A page turned by hand stays: the next
 * one comes when the voice changes page, or is called again.
 *
 * @param shown - the page on screen
 */
export function useSpokenInPdf({ page, setPage, layer, ready }: SpokenPage): void {
  const sentence = useSpoken()
  const { look, called } = useListeningHere() ?? {}
  const spoken = sentence?.page
  useEffect(() => {
    if (spoken) setPage(spoken)
  }, [spoken, called, setPage])
  useEffect(() => look?.(page), [look, page])
  useEffect(() => {
    if (!sentence || !ready || sentence.page !== page || !layer.current) return
    light(rangeOf(layer.current, sentence))
    return () => light(null)
  }, [sentence, page, ready, layer])
}
