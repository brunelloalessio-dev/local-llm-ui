// Runs the work on PDFs in a thread of its own, with a time and a memory limit.
import { Worker } from 'node:worker_threads'
import workerPath from './pdfWorker?modulePath'
import { PDF_WORK_MEMORY_MB, PDF_WORK_TIMEOUT_MS } from '../shared/limits'
import type { PdfFacts, PdfPlan } from './pdfWork'

/**
 * One job in a new thread.
 *
 * @param workerData - the files and, to write, the plan
 * @returns what the thread answered
 * @throws «password», «unreadable», or «slow» when it took too long or too much memory
 */
function inThread<T>(workerData: { files: Uint8Array[]; plan?: PdfPlan }): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(workerPath, {
      workerData,
      resourceLimits: { maxOldGenerationSizeMb: PDF_WORK_MEMORY_MB }
    })
    /** Ends the wait and throws the thread away; whatever comes after the first end does nothing. */
    const finish = (end: () => void) => {
      clearTimeout(timer)
      void worker.terminate()
      end()
    }
    const timer = setTimeout(() => finish(() => reject(new Error('slow'))), PDF_WORK_TIMEOUT_MS)
    worker.once('message', (answer: { result?: T; failure?: string }) =>
      finish(() => (answer.result === undefined ? reject(new Error(answer.failure)) : resolve(answer.result)))
    )
    worker.once('error', () => finish(() => reject(new Error('slow'))))
    worker.once('exit', () => finish(() => reject(new Error('slow'))))
  })
}

/** `inspectPdf` in a thread. @param file - the bytes @returns pages, fields and signature */
export const inspectInThread = (file: Uint8Array): Promise<PdfFacts> => inThread({ files: [file] })

/** `buildPdfs` in a thread. @param files - the PDFs of the card @param plan - what to write @returns the new files */
export const buildInThread = (files: Uint8Array[], plan: PdfPlan): Promise<Uint8Array[]> => inThread({ files, plan })
