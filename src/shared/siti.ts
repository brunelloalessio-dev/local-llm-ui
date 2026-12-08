import type { ToolTrace } from './types'

/**
 * The site name, without «www.». If it is not an address, it stays as it is.
 *
 * @example sitoDi('https://www.example.org/a') // 'example.org'
 */
export function sitoDi(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

/** True for a step that failed. ! It relies on the wording of the label, saved in chats. */
const fallito = (passo: ToolTrace): boolean => passo.label.includes('non riuscita')

/**
 * The pages actually read, one per site: they are the tags above the answer.
 *
 * @param passi The tool steps of an answer.
 */
export function pagineLette(passi: ToolTrace[]): { sito: string; url: string }[] {
  const viste = new Map<string, string>()
  for (const passo of passi) {
    if (passo.name !== 'fetch_page' || fallito(passo)) continue
    // Older chats have no sources: the address is the first line of the detail.
    const url = passo.sources?.[0]?.url || passo.detail.split('\n')[0] || ''
    if (!url.startsWith('http')) continue
    const sito = sitoDi(url)
    if (!viste.has(sito)) viste.set(sito, url)
  }
  return [...viste].map(([sito, url]) => ({ sito, url }))
}

/**
 * The line that stays above the answer. Older chats have no seconds.
 *
 * @param passi The tool steps.
 * @param pensiero The model showed its reasoning.
 * @param secondi Time spent reasoning, if known.
 * @param testi Words in the interface language.
 * @returns The two parts joined, or ''.
 */
export function riassuntoLavoro(
  passi: ToolTrace[],
  pensiero: boolean,
  secondi: number | undefined,
  testi: { ragionamento: string; ragionato: (secondi: number) => string }
): string {
  const ragionato = pensiero ? (secondi ? testi.ragionato(secondi) : testi.ragionamento) : ''
  return [ragionato, passi.length ? riassuntoPassi(passi) : ''].filter(Boolean).join(' · ')
}

/**
 * The title summing up the steps, once the answer is finished.
 *
 * @param passi The tool steps.
 * @returns A short sentence in Italian.
 */
export function riassuntoPassi(passi: ToolTrace[]): string {
  const lette = pagineLette(passi).length
  if (lette) return lette === 1 ? 'Ho letto 1 pagina' : `Ho letto ${lette} pagine`
  const ricerche = passi.filter((passo) => passo.name !== 'calcola')
  if (!ricerche.length) return 'Ho fatto i conti'
  return ricerche.every(fallito) ? 'La ricerca non è riuscita' : 'Ho cercato in rete'
}
