import { useEffect, useMemo, useState } from 'react'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import { textPages } from '../../../../shared/documentCitations'
import { findAll, type TextMatch } from '../../../../shared/findText'
import { FIND_MATCHES_MAX } from '../../../../shared/limits'
import { markFound, useFindHere } from './useDocumentFind'
import type { PageLayer } from './usePdfTextLayer'

type Content = Awaited<ReturnType<PDFPageProxy['getTextContent']>>
/** The words of a page as one text, and where each piece pdf.js gives starts in it. */
type PageWords = { text: string; starts: number[]; content: Content | null }

/** Puts the pieces of a page in a row. ! In the same order, and as many, as the boxes `TextLayer` makes. */
function wordsOf(content: Content): PageWords {
  let text = ''
  const starts: number[] = []
  for (const item of content.items) {
    if (!('str' in item)) continue
    starts.push(text.length)
    text += item.str + (item.hasEOL ? '\n' : '')
  }
  return { text, starts, content }
}

/** The words of every page. A scanned page has none of its own: what Fioca read there is searched, without colour. */
async function readPages(pdf: PDFDocumentProxy, read: string): Promise<PageWords[]> {
  const scanned = new Map(textPages(read).map((part) => [part.page, part.text]))
  const out: PageWords[] = []
  for (let page = 1; page <= pdf.numPages; page += 1) {
    const words = wordsOf(await (await pdf.getPage(page)).getTextContent())
    out.push(words.text.trim() ? words : { text: scanned.get(page) ?? '', starts: [], content: null })
  }
  return out
}

/** The range over a match, across the boxes of the page. Null when a box has no text. */
function rangeOf({ start, end }: TextMatch, { starts }: PageWords, boxes: HTMLElement[]): Range | null {
  /** The box that holds a place of the text, and the place inside it. */
  const at = (place: number) => {
    let index = starts.findLastIndex((first) => first <= place)
    while (index > 0 && !boxes[index]?.firstChild) index -= 1
    const node = boxes[index]?.firstChild
    return node ? { node, offset: Math.min(place - starts[index], node.textContent?.length ?? 0) } : null
  }
  const [first, last] = [at(start), at(end - 1)]
  if (!first || !last) return null
  const range = document.createRange()
  range.setStart(first.node, first.offset)
  range.setEnd(last.node, Math.min(last.offset + 1, last.node.textContent?.length ?? 0))
  return range
}

/** The PDF being shown: which page, how to turn it, and the text Fioca read from it. */
export type ShownPdf = { pdf: PDFDocumentProxy | null; page: number; setPage: (page: number) => void; read: string }

/**
 * Finds words in a PDF: it counts them on every page, turns to the page of the one shown and colours it there.
 *
 * @param shown - the PDF
 * @param shown - the words laid over the page on screen, from `usePdfTextLayer`
 */
export function usePdfFind({ pdf, page, setPage, read }: ShownPdf, shown: PageLayer | null) {
  const { query, current, setTotal } = useFindHere()
  const [pages, setPages] = useState<PageWords[] | null>(null)
  const searching = query !== ''

  // The pages are read at the first search, and kept while the document is open.
  useEffect(() => {
    if (!pdf || !searching || pages) return
    let live = true
    readPages(pdf, read).then(
      (all) => live && setPages(all),
      () => live && setPages([])
    )
    return () => {
      live = false
    }
  }, [pdf, read, searching, pages])

  const matches = useMemo(
    () =>
      (pages ?? [])
        .flatMap((words, index) => (query ? findAll(words.text, query) : []).map((at) => ({ page: index + 1, at })))
        .slice(0, FIND_MATCHES_MAX),
    [pages, query]
  )
  useEffect(() => {
    // ! No PDF, no count: a locked one shows its text, which counts for itself.
    if (pdf) setTotal(searching && !pages ? null : matches.length)
  }, [pdf, searching, pages, matches, setTotal])

  const now = matches[current]
  const pageNow = now?.page
  // Only a new match turns the page: turning it by hand stays possible while searching.
  useEffect(() => {
    if (pageNow) setPage(pageNow)
  }, [pageNow, now, setPage])

  useEffect(() => {
    const words = pages?.[page - 1]
    const here = matches.filter((match) => match.page === page)
    if (!words?.content || shown?.page !== page || !here.length) return
    const ranges = here.map((match) => rangeOf(match.at, words, shown.boxes))
    markFound(
      ranges.filter((range) => range !== null),
      ranges[here.indexOf(now)] ?? undefined
    )
    return () => markFound([])
  }, [shown, page, pages, matches, now])
}
