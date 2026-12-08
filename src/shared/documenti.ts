import type { Documento } from './types'

/** Beyond this many characters a document is cut. */
export const DOCUMENTO_MAX = 150_000
/** Largest part a long document is read in. */
const PARTE_MAX = 24_000
/** With an external service the context size is unknown: it is assumed large. */
const SPAZIO_ESTERNO = 100_000

/**
 * How many characters of documents fit whole in the context, leaving room for the answer.
 *
 * @param numCtx Context size of the local model, in tokens.
 * @param esterno The model is on an external service.
 */
export function spazioDocumenti(numCtx: number, esterno = false): number {
  if (esterno) return SPAZIO_ESTERNO
  return Math.min(120_000, Math.max(4000, Math.round((numCtx - 4500) * 3.3)))
}

/**
 * How much of a web page is read: with little context four whole pages would not fit.
 *
 * @param numCtx Context size of the local model, in tokens.
 * @param esterno The model is on an external service.
 */
export function caratteriPagina(numCtx: number, esterno = false): number {
  return Math.min(8000, Math.max(2000, Math.floor(spazioDocumenti(numCtx, esterno) / 4)))
}

/**
 * True if the documents together exceed the space, so they must be read in parts.
 *
 * @param documenti Attached documents.
 * @param spazio From `spazioDocumenti`.
 */
export function troppoLunghi(documenti: Documento[], spazio: number): boolean {
  return documenti.reduce((totale, doc) => totale + doc.testo.length, 0) > spazio
}

/** Characters of each part, given the space available. */
export function grandezzaParte(spazio: number): number {
  return Math.min(PARTE_MAX, spazio)
}

/**
 * Cuts a text into parts, preferably at the end of a paragraph or sentence.
 *
 * @param testo The whole text.
 * @param grandezza Maximum characters per part.
 * @returns The parts, trimmed and in order.
 */
export function dividi(testo: string, grandezza: number): string[] {
  const parti: string[] = []
  let resto = testo
  while (resto.length > grandezza) {
    const finestra = resto.slice(0, grandezza)
    const taglio = ['\n\n', '\n', '. ', ' ']
      .map((segno) => finestra.lastIndexOf(segno))
      .find((posizione) => posizione > grandezza * 0.6)
    const fine = taglio === undefined ? grandezza : taglio + 1
    parti.push(resto.slice(0, fine).trim())
    resto = resto.slice(fine)
  }
  if (resto.trim()) parti.push(resto.trim())
  return parti
}
