// The thread PDFs are opened and written in for the PDF card: it gets one job, answers once and is thrown away.
import { parentPort, workerData } from 'node:worker_threads'
import { buildPdfs, inspectPdf, type PdfPlan } from './pdfWork'

const { files, plan } = workerData as { files: Uint8Array[]; plan?: PdfPlan }
void (plan ? buildPdfs(files, plan) : inspectPdf(files[0])).then(
  (result) => parentPort?.postMessage({ result }),
  (error: unknown) => parentPort?.postMessage({ failure: error instanceof Error ? error.message : String(error) })
)
