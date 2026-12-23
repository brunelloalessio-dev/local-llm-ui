// The thread PDFs are opened and written in for the PDF card and for a marked copy: it gets one job, answers once and is thrown away.
import { parentPort, workerData } from 'node:worker_threads'
import type { PdfMark } from '../shared/pdfMarks'
import { buildPdfs, inspectPdf, markPdf, type PdfPlan } from './pdfWork'

const { files, plan, marks } = workerData as { files: Uint8Array[]; plan?: PdfPlan; marks?: PdfMark[] }
void (marks ? markPdf(files[0], marks) : plan ? buildPdfs(files, plan) : inspectPdf(files[0])).then(
  (result) => parentPort?.postMessage({ result }),
  (error: unknown) => parentPort?.postMessage({ failure: error instanceof Error ? error.message : String(error) })
)
