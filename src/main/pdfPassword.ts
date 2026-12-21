// The password of a PDF that this process opens for a project, asked to the window that chose the file.
// ! Only over IPC, and only while the file is being read: it is not saved, logged or sent anywhere.
import { randomUUID } from 'crypto'
import { ipcMain, type WebContents } from 'electron'
import { PDF_PASSWORD_MAX } from '../shared/limits'
import type { PasswordQuestion } from '../shared/pdfPassword'
import { boundedText } from '../shared/validate'

/** Who is waiting for an answer, by question. */
const waiting = new Map<string, (password: string | null) => void>()

/**
 * Asks the window for the password of a file.
 *
 * @param window - the one that chose the file
 * @param name - name of the file, to show
 * @param wrong - whether the password before did not open it
 * @returns the password, or null when the file is left out or the window is gone
 */
export function askPdfPassword(window: WebContents, name: string, wrong: boolean): Promise<string | null> {
  if (window.isDestroyed()) return Promise.resolve(null)
  const id = randomUUID()
  return new Promise<string | null>((resolve) => {
    // ! A window closed or loaded again never answers: without this the files after it would wait for ever.
    const gone = () => resolve(null)
    window.once('destroyed', gone)
    window.once('did-start-loading', gone)
    waiting.set(id, (password) => {
      window.off('destroyed', gone)
      window.off('did-start-loading', gone)
      resolve(password)
    })
    window.send('pdf:password', { id, name, wrong } satisfies PasswordQuestion)
  }).finally(() => waiting.delete(id))
}

ipcMain.handle('pdf:password-answer', (_event, id: unknown, password: unknown) => {
  const given = boundedText(password, PDF_PASSWORD_MAX)
  waiting.get(boundedText(id))?.(password === null ? null : given)
})
