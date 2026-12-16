// Reads the old binary Word (`.doc`) and Excel (`.xls`) files, in a thread of their own with a time and a
// memory limit: a broken or hostile file costs at most that thread. Only on the computer: the phone's page
// does not carry these readers, which are heavy.
import { ipcMain } from 'electron'
import { Worker } from 'node:worker_threads'
import workerPath from './oldOfficeWorker?modulePath'
import { FILE_MAX, OLD_OFFICE_MEMORY_MB, OLD_OFFICE_TIMEOUT_MS } from '../shared/limits'
import { DOCUMENT_MAX } from '../shared/documentParts'

/** The old formats this reader knows. */
export const OLD_OFFICE_EXTENSIONS = ['doc', 'xls']

/**
 * The text of an old Word or Excel file.
 *
 * @param bytes - the file
 * @param extension - `doc` or `xls`
 * @returns the text, cut a little beyond what a document may hold
 * @throws If the file cannot be read, is too big, or takes too long.
 * @example await oldOfficeText(bytes, 'xls') // 'Foglio «Conti»\nCasa\t10'
 */
export function oldOfficeText(bytes: Uint8Array, extension: string): Promise<string> {
  if (!OLD_OFFICE_EXTENSIONS.includes(extension)) return Promise.reject(new Error('Not an old Office file'))
  if (bytes.byteLength < 1 || bytes.byteLength > FILE_MAX) return Promise.reject(new Error('File too big'))
  return new Promise<string>((resolve, reject) => {
    const worker = new Worker(workerPath, {
      workerData: { bytes, extension },
      resourceLimits: { maxOldGenerationSizeMb: OLD_OFFICE_MEMORY_MB }
    })
    let done = false
    /** Ends the wait once, and throws the thread away. */
    const finish = (text: string | null, error?: string) => {
      if (done) return
      done = true
      clearTimeout(timer)
      void worker.terminate()
      if (text === null) reject(new Error(error || 'Unreadable'))
      else resolve(text.slice(0, DOCUMENT_MAX * 2))
    }
    const timer = setTimeout(() => finish(null, 'Too slow'), OLD_OFFICE_TIMEOUT_MS)
    worker.once('message', (message: { text?: string; failure?: string }) =>
      finish(typeof message.text === 'string' ? message.text : null, message.failure)
    )
    worker.once('error', (error: Error) => finish(null, error.message))
    worker.once('exit', () => finish(null, 'Stopped'))
  })
}

// Only the window asks: never in `operations.ts`, so no other device sends a binary file to parse here.
ipcMain.handle('office:old', async (_event, data: unknown, extension: unknown): Promise<string | null> => {
  if (!(data instanceof Uint8Array) || typeof extension !== 'string') return null
  try {
    return await oldOfficeText(data, extension)
  } catch {
    return null
  }
})
