import { useEffect, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'

/** A note that was already in the file, and where it is on the page as it is seen (0 to 1). */
export type FileNote = { text: string; x: number; y: number }

/**
 * The notes already in a PDF, such as those of a copy marked before, or written in Preview.
 *
 * @param pdf - the document, null while it opens
 * @param page - the page on screen
 * @returns the notes of the page
 */
export function usePdfNotes(pdf: PDFDocumentProxy | null, page: number): FileNote[] {
  const [notes, setNotes] = useState<FileNote[]>([])
  useEffect(() => {
    if (!pdf) return
    let live = true
    void pdf
      .getPage(page)
      .then(async (proxy) => {
        const view = proxy.getViewport({ scale: 1 })
        const found: FileNote[] = []
        for (const item of await proxy.getAnnotations()) {
          const text = String(item.contentsObj?.str ?? '').trim()
          if (!text || !['Text', 'Highlight', 'Underline'].includes(item.subtype)) continue
          const [ax, ay] = view.convertToViewportPoint(item.rect[0], item.rect[1])
          const [bx, by] = view.convertToViewportPoint(item.rect[2], item.rect[3])
          found.push({ text, x: Math.max(ax, bx) / view.width, y: Math.min(ay, by) / view.height })
        }
        if (live) setNotes(found)
      })
      .catch(() => undefined)
    return () => {
      live = false
      setNotes([])
    }
  }, [pdf, page])
  return notes
}
