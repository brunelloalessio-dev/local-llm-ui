// The attached PDFs and photos of a card, opened to draw their pages.
import { useEffect, useRef, useState } from 'react'
import { getDocument } from 'pdfjs-dist'
import { photosOf } from '../../../../shared/attachments'
import type { PdfSource } from '../../../../shared/pdfCard'
// Sets the worker of pdf.js.
import '../../textDocument'
import type { PageArt } from '../pdfSign/pageArt'
import { useOpenChat } from './conversation'

/** The files, one for each source: null when it cannot be opened. Undefined while they are being read. */
export type PdfFiles = (PageArt | null)[] | undefined

/**
 * Opens the PDFs of a card; a photo is taken from the chat. Only in the window, which alone can read them.
 *
 * @param sources - the files of the card
 * @returns the open files, in the order of the sources
 */
export function usePdfFiles(sources: PdfSource[]): PdfFiles {
  const chat = useOpenChat().conversation
  const chatId = chat?.id ?? ''
  const [files, setFiles] = useState<PdfFiles>(undefined)
  // The sources of a saved card never change, but every state from the computer brings a new copy of them.
  const key = JSON.stringify(sources.map((source) => [source.messageId, source.index, source.photo ?? 0]))
  // Read inside the effect without starting it again at every word of an answer.
  const photos = useRef<(messageId: string) => string[]>(() => [])
  useEffect(() => {
    photos.current = (messageId) => photosOf(chat?.messages.find((message) => message.id === messageId))
  })
  useEffect(() => {
    let gone = false
    const opened: ReturnType<typeof getDocument>[] = []
    /** One file, or null when it is gone or broken. */
    const read = async ([messageId, index, photo]: [string, number, number]): Promise<PageArt | null> => {
      if (photo) return photos.current(messageId)[index] ?? null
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
    void Promise.all((JSON.parse(key) as [string, number, number][]).map(read)).then((all) => {
      if (!gone) setFiles(all)
    })
    return () => {
      gone = true
      for (const loading of opened) void loading.destroy()
    }
  }, [chatId, key])
  return files
}
