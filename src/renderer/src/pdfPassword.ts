// Opening a PDF that may be locked by a password. The question is drawn by `PdfPasswordSheet`, which must be on screen.
// ! The password lives here only while its file is being read. From a phone it never leaves the phone: the PDF is
// ! opened there.
import { useSyncExternalStore } from 'react'
import { getDocument, type PDFDocumentLoadingTask } from 'pdfjs-dist'
import { askWhenLocked } from '../../shared/pdfPassword'

/** The question on screen. */
export type PasswordAsked = { name: string; wrong: boolean; answer: (password: string | null) => void }

let asked: PasswordAsked | null = null
/** One question at a time: two files dropped together ask one after the other. */
let queue: Promise<unknown> = Promise.resolve()
const listeners = new Set<() => void>()

/** Shows a question, or takes it away. */
function show(next: PasswordAsked | null): void {
  asked = next
  for (const listener of listeners) listener()
}

/**
 * Asks for the password of a PDF.
 *
 * @param name - name of the file
 * @param wrong - whether the password before did not open it
 * @returns the password, or null when it is left closed; null at once where nobody can be asked
 */
export function askPdfPassword(name: string, wrong: boolean): Promise<string | null> {
  const next = queue.then(() => {
    if (!listeners.size) return null
    return new Promise<string | null>((resolve) =>
      show({
        name,
        wrong,
        answer: (password) => {
          show(null)
          resolve(password)
        }
      })
    )
  })
  queue = next
  return next
}

/** @returns the question to draw, or null */
export const usePasswordAsked = (): PasswordAsked | null =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => asked
  )

/** The passwords of the files being read: a scan is opened once for its text and again for its pages. */
const inUse = new WeakMap<File, string>()

/** Forgets the password of a file. @param file - the file just read */
export const forgetPassword = (file: File): boolean => inUse.delete(file)

/**
 * Opens a PDF picked by the user, asking for its password when it has one.
 *
 * @param file - the PDF
 * @returns what `getDocument` gives: wait for `promise`, then `destroy`
 */
export async function openPickedPdf(file: File): Promise<PDFDocumentLoadingTask> {
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()), password: inUse.get(file) })
  askWhenLocked(loading, async (wrong) => {
    const password = await askPdfPassword(file.name, wrong)
    if (password !== null) inUse.set(file, password)
    return password
  })
  return loading
}
