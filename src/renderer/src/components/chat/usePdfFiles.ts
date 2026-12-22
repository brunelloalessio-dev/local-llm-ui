// The attached PDFs of a card, opened by pdf.js to draw their pages.
import { useEffect, useState } from 'react'
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfSource } from '../../../../shared/pdfCard'
// Sets the worker of pdf.js.
import '../../textDocument'
import { useOpenChat } from './conversation'

/** The files, one for each source: null when it cannot be opened. Undefined while they are being read. */
export type PdfFiles = (PDFDocumentProxy | null)[] | undefined

/**
 * Opens the PDFs of a card. Only in the window, which alone can read them.
 *
 * @param sources - the files of the card
 * @returns the open files, in the order of the sources
 */
export function usePdfFiles(sources: PdfSource[]): PdfFiles {
  const chatId = useOpenChat().conversation?.id ?? ''
  const [files, setFiles] = useState<PdfFiles>(undefined)
  // The sources of a saved card never change, but every state from the computer brings a new copy of them.
  const key = JSON.stringify(sources.map((source) => [source.messageId, source.index]))
  useEffect(() => {
    let gone = false
    const opened: ReturnType<typeof getDocument>[] = []
    /** One file, or null when it is gone or broken. */
    const read = async ([messageId, index]: [string, number]): Promise<PDFDocumentProxy | null> => {
      try {
        const data = await window.lume.originals?.read(chatId, messageId, index)
        if (!data || gone) return null
        const loading = getDocument({ data })
        opened.push(loading)
        return await loading.promise
      } catch {
        return null
      }
    }
    void Promise.all((JSON.parse(key) as [string, number][]).map(read)).then((all) => {
      if (!gone) setFiles(all)
    })
    return () => {
      gone = true
      for (const loading of opened) void loading.destroy()
    }
  }, [chatId, key])
  return files
}
