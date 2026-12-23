// Reads the rows of an Excel or CSV as they are seen in the sheet, in a thread with a time and a memory limit.
import { Worker } from 'node:worker_threads'
import workerPath from './sheetRowsWorker?modulePath'
import { OLD_OFFICE_MEMORY_MB, OLD_OFFICE_TIMEOUT_MS } from '../shared/limits'
import type { Lingua } from '../shared/lingue/index'

/** A row of a sheet: its number, as the sheet shows it, and its cells. */
export type NumberedRow = { number: number; cells: string[] }

/** The rows in sight, how many are hidden, and whether the sheet went on past what is looked at. */
export type SheetRows = { rows: NumberedRow[]; hidden: number; cut: boolean }

/**
 * The rows of the first visible sheet that has at least two.
 *
 * @param bytes - the file
 * @param csv - whether it is a CSV
 * @param language - of the computer, for decimals and dates
 * @returns the rows in sight, the first being the names of the columns; none when there is nothing under them
 * @throws If the file cannot be read, or takes too long.
 */
export function sheetRows(bytes: Uint8Array, csv: boolean, language: Lingua): Promise<SheetRows> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerPath, {
      workerData: { bytes, csv, language },
      resourceLimits: { maxOldGenerationSizeMb: OLD_OFFICE_MEMORY_MB }
    })
    /** Ends the wait and throws the thread away; whatever comes after the first end does nothing. */
    const finish = (end: () => void) => {
      clearTimeout(timer)
      void worker.terminate()
      end()
    }
    const timer = setTimeout(() => finish(() => reject(new Error('Too slow'))), OLD_OFFICE_TIMEOUT_MS)
    worker.once('message', (answer: SheetRows | { failure: string }) =>
      finish(() => ('rows' in answer ? resolve(answer) : reject(new Error(answer.failure))))
    )
    worker.once('error', (error: Error) => finish(() => reject(error)))
    worker.once('exit', () => finish(() => reject(new Error('Stopped'))))
  })
}
