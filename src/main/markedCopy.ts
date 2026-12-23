/**
 * «Save a copy» of a PDF marked in the viewer. ! Window only (IPC, not in `operations.ts`): the file is asked by
 * attachment, the copy goes where the system's dialog says, and the original is never written over.
 */
import { BrowserWindow, ipcMain } from 'electron'
import { marksFrom, type MarkedCopy } from '../shared/pdfMarks'
import { computerTexts } from './language'
import { pathOf, readOriginal } from './originals'
import { markInThread } from './pdfRunner'
import { saveOne, systemDialogs, type SaveDialogs } from './pdfSave'
import { basename } from 'node:path'

/**
 * Writes the copy.
 *
 * @param place - the chat, the message and the place of the attachment, not trusted
 * @param marks - the marks, not trusted
 * @param dialogs - where to ask the person
 * @returns the name it was saved as, or what went wrong; neither when the dialog was closed
 */
export async function saveMarkedCopy(
  place: [chat: unknown, message: unknown, index: unknown],
  marks: unknown,
  dialogs: SaveDialogs
): Promise<MarkedCopy> {
  const words = computerTexts().pdf
  const good = marksFrom(marks)
  if (!good) return { problem: words.failed }
  const path = pathOf(...place)
  const file = await readOriginal(...place)
  if (!path || !file) return { problem: words.missing }
  try {
    const { bytes, signed } = await markInThread(file, good)
    const name = `${basename(path).replace(/\.pdf$/i, '')}-${computerTexts().marks.suffix}.pdf`
    const saved = await saveOne(bytes, { name, dialogs, originals: [path] })
    if (saved === 'original') return { problem: words.original }
    return saved ? { savedAs: saved.savedAs, signed } : {}
  } catch (error) {
    const locked = error instanceof Error && error.message === 'password'
    return { problem: locked ? words.password : words.failed }
  }
}

/** Window only: nobody on the network can have a file written here. */
export function registerMarkedCopy(): void {
  ipcMain.handle('original:marked-copy', (event, chat: unknown, message: unknown, index: unknown, marks: unknown) =>
    saveMarkedCopy([chat, message, index], marks, systemDialogs(BrowserWindow.fromWebContents(event.sender)))
  )
}
