import type { Testi } from '../../shared/lingue/index'
import { MAX_PHOTOS, OCR_BATCH, OCR_PAGES_MAX } from '../../shared/limits'
import { joinPdfPages } from '../../shared/pdfPages'
import { forgetPassword, openPickedPdf } from './pdfPassword'

/** Longest side of a rendered page, in pixels: a bit more than a photo, so small print stays readable. */
const PAGE_SIDE = 1280

/** For text recognition the page is drawn larger: small print has to stay crisp. */
const OCR_SIDE = 2000

/**
 * Draws pages of a PDF as JPEG pictures.
 *
 * @param file The PDF.
 * @param first Number of the first page, from 1.
 * @param count Most pages to draw; fewer if the file ends.
 * @param side Longest side of a page, in pixels.
 * @param failure What to say if a page cannot be drawn.
 * @returns One `data:image/jpeg` URL per page, and how many pages the file has.
 * @throws If the PDF cannot be drawn.
 */
async function drawPages(file: File, first: number, count: number, side: number, failure: string) {
  const loading = await openPickedPdf(file)
  try {
    const pdf = await loading.promise
    const pictures: string[] = []
    const last = Math.min(pdf.numPages, first + count - 1)
    for (let index = first; index <= last; index += 1) {
      const page = await pdf.getPage(index)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: side / Math.max(base.width, base.height) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error(failure)
      // A white page: JPEG has no transparency and a scan may leave the background empty.
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvas, canvasContext: context, viewport }).promise
      pictures.push(canvas.toDataURL('image/jpeg', 0.8))
    }
    return { pictures, total: pdf.numPages }
  } finally {
    await loading.destroy()
  }
}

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
  try {
    if (free < 1) throw new Error(texts.unaFoto)
    return (await drawPages(file, 1, free, PAGE_SIDE, texts.pdfIlleggibile)).pictures
  } catch (error) {
    throw new Error(free < 1 ? texts.unaFoto : texts.pdfIlleggibile, { cause: error })
  } finally {
    forgetPassword(file)
  }
}

/**
 * Reads the text of a scanned PDF with Apple's Vision, through the window. Only on the Mac, in the window:
 * elsewhere (phone, Windows) the pages go in as photos instead.
 * Pages are drawn and read a few at a time, up to `OCR_PAGES_MAX`.
 *
 * @param file The PDF, with no text in it.
 * @returns The text, one paragraph per page, or an empty string when it cannot be read this way.
 */
export async function scannedPdfText(file: File): Promise<string> {
  const read = window.lume.readImageText
  if (!read) return ''
  try {
    const found: { number: number; text: string }[] = []
    let total = 0
    for (let first = 1; first <= OCR_PAGES_MAX && (total === 0 || first <= total); first += OCR_BATCH) {
      const drawn = await drawPages(file, first, Math.min(OCR_BATCH, OCR_PAGES_MAX - first + 1), OCR_SIDE, '')
      total = drawn.total
      const texts = await read(drawn.pictures)
      if (!texts) return ''
      texts.forEach((text, index) => found.push({ number: first + index, text: text.replace(/\s+/g, ' ').trim() }))
    }
    if (!found.some((page) => page.text)) return ''
    return joinPdfPages(found, total > OCR_PAGES_MAX ? OCR_PAGES_MAX : null)
  } catch {
    return ''
  }
}
