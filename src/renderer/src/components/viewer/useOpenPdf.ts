import { useEffect, useState } from 'react'
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist'
import { askWhenLocked, isLockedPdf } from '../../../../shared/pdfPassword'
import { askPdfPassword } from '../../pdfPassword'
// Sets the worker of pdf.js.
import '../../textDocument'

/**
 * Opens a PDF to draw its pages, asking for its password when it has one.
 *
 * @param data - the bytes of the file
 * @param name - its name, for the question
 * @returns the open file, null until then, why it does not open, and whether it is protected
 */
export function useOpenPdf(data: Uint8Array, name: string) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [problem, setProblem] = useState<'' | 'broken' | 'locked'>('')
  const [secret, setSecret] = useState(false)

  useEffect(() => {
    // pdf.js takes the buffer for itself: it gets a copy.
    const loading = getDocument({ data: data.slice() })
    let gone = false
    askWhenLocked(loading, async (wrong) => {
      if (gone) return null
      setSecret(true)
      return askPdfPassword(name, wrong)
    })
    loading.promise.then(
      async (loaded) => {
        // ! A file can be locked against changes and open without a word: its copy could not be written either.
        const limits = await loaded.getPermissions().catch(() => null)
        if (gone) return
        if (limits) setSecret(true)
        setPdf(loaded)
      },
      (error) => !gone && setProblem(isLockedPdf(error) ? 'locked' : 'broken')
    )
    return () => {
      gone = true
      void loading.destroy()
    }
  }, [data, name])

  return { pdf, problem, secret }
}
