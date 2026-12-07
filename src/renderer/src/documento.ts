import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { DOCUMENTO_MAX } from '../../shared/documenti'
import type { Documento } from '../../shared/types'

const FILE_MAX = 20 * 1024 * 1024
const PAGINE_MAX = 120

GlobalWorkerOptions.workerSrc = workerUrl

function taglia(nome: string, testo: string): Documento {
  const pulito = testo.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (pulito.length < 1) throw new Error('In questo file non c’è testo da leggere.')
  const tagliato = pulito.length > DOCUMENTO_MAX
  return { nome: nome.slice(0, 120), testo: pulito.slice(0, DOCUMENTO_MAX), tagliato }
}

async function testoPdf(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loading = getDocument({ data })
  const pdf = await loading.promise
  try {
    const pagine = Math.min(pdf.numPages, PAGINE_MAX)
    const blocchi: string[] = []
    for (let indice = 1; indice <= pagine; indice += 1) {
      const page = await pdf.getPage(indice)
      const content = await page.getTextContent()
      const riga = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (riga) blocchi.push(riga)
    }
    if (pdf.numPages > PAGINE_MAX) blocchi.push(`Il documento continua oltre le prime ${PAGINE_MAX} pagine, che non sono state lette.`)
    return blocchi.join('\n\n')
  } finally {
    await loading.destroy()
  }
}

export async function preparaDocumento(file: File): Promise<Documento> {
  if (file.size > FILE_MAX) throw new Error('Il documento è troppo pesante.')
  const nome = (file.name || 'documento').replace(/[\r\n]/g, ' ').trim() || 'documento'
  const ext = nome.split('.').pop()?.toLowerCase() || ''
  const testoPuro = file.type.startsWith('text/') || ['txt', 'md', 'markdown', 'csv', 'json'].includes(ext)
  if (file.type === 'application/pdf' || ext === 'pdf') {
    try {
      return taglia(nome, await testoPdf(file))
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('In questo file')) throw error
      throw new Error('Questo PDF non si legge. Se è una scansione, serve una foto della pagina.')
    }
  }
  if (!testoPuro) throw new Error('Usa un PDF o un file di testo.')
  return taglia(nome, await file.text())
}
