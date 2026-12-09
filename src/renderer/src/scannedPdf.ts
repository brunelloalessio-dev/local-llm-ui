import { getDocument } from 'pdfjs-dist'
import type { Testi } from '../../shared/lingue/index'
import { MAX_PHOTOS } from '../../shared/limits'

/** Longest side of a rendered page, in pixels: a bit more than a photo, so small print stays readable. */
const PAGE_SIDE = 1280

/**
 * Draws the first pages of a scanned PDF as JPEG pictures, to give them to a model that sees images.
 *
 * @param file The PDF, with no text in it.
 * @param taken Photos already attached to the message.
 * @param texts Error messages in the user's language.
 * @returns One `data:image/jpeg` URL per page, as many as there are free photo places.
 * @throws If no photo place is free or the PDF cannot be drawn.
 */
export async function scannedPdfPhotos(file: File, taken: number, texts: Testi['allegati']): Promise<string[]> {
  const free = MAX_PHOTOS - taken
  if (free < 1) throw new Error(texts.unaFoto)
  const loading = getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const pdf = await loading.promise
    const pictures: string[] = []
    for (let index = 1; index <= Math.min(pdf.numPages, free); index += 1) {
      const page = await pdf.getPage(index)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: PAGE_SIDE / Math.max(base.width, base.height) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error(texts.pdfIlleggibile)
      // A white page: JPEG has no transparency and a scan may leave the background empty.
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvas, canvasContext: context, viewport }).promise
      pictures.push(canvas.toDataURL('image/jpeg', 0.8))
    }
    return pictures
  } catch (error) {
    throw error instanceof Error && error.message === texts.unaFoto ? error : new Error(texts.pdfIlleggibile)
  } finally {
    await loading.destroy()
  }
}
