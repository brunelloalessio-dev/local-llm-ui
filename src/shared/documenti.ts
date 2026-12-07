import type { Documento } from './types'

/** Oltre questi caratteri un documento si taglia. */
export const DOCUMENTO_MAX = 150_000
const PARTE_MAX = 24_000
/** Con un servizio esterno il contesto non si sa: si presume ampio. */
const SPAZIO_ESTERNO = 100_000

/** Quanti caratteri di documenti entrano interi nel contesto, lasciando posto alla risposta. */
export function spazioDocumenti(numCtx: number, esterno = false): number {
  if (esterno) return SPAZIO_ESTERNO
  return Math.min(120_000, Math.max(4000, Math.round((numCtx - 4500) * 3.3)))
}

/** Quanto di una pagina web si legge: con poco contesto quattro pagine intere non ci starebbero. */
export function caratteriPagina(numCtx: number, esterno = false): number {
  return Math.min(8000, Math.max(2000, Math.floor(spazioDocumenti(numCtx, esterno) / 4)))
}

export function troppoLunghi(documenti: Documento[], spazio: number): boolean {
  return documenti.reduce((totale, doc) => totale + doc.testo.length, 0) > spazio
}

export function grandezzaParte(spazio: number): number {
  return Math.min(PARTE_MAX, spazio)
}

/** Taglia il testo in parti, preferendo la fine di un paragrafo o di una frase. */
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
