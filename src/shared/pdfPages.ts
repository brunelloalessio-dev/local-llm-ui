/**
 * The text of a PDF with the real page number in front of each page.
 * The model may cite only these numbers: they are written by the program, not guessed.
 */

/** One page already taken from the file. `number` is the page in the PDF, starting at 1. */
export type PdfPage = { number: number; text: string }

/**
 * Joins the pages. An empty page is left out, and its number is not given to another page.
 * When the file was longer than the cap, a last line says the rest was not read.
 *
 * @param pages - the pages that were read, in order
 * @param stoppedAt - the cap, when the file had more pages; otherwise null
 * @returns the text the model reads
 * @example joinPdfPages([{ number: 2, text: 'Ciao' }], null) // '[pagina 2]\nCiao'
 */
export function joinPdfPages(pages: PdfPage[], stoppedAt: number | null): string {
  const blocks = pages
    .map((page) => ({ number: page.number, text: page.text.replace(/\s+/g, ' ').trim() }))
    .filter((page) => page.text.length > 0)
    .map((page) => `[pagina ${page.number}]\n${page.text}`)
  if (stoppedAt !== null) {
    blocks.push(`Il documento continua oltre le prime ${stoppedAt} pagine, che non sono state lette.`)
  }
  return blocks.join('\n\n')
}
