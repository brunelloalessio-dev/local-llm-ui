import type { ToolTrace } from './types'

/** Il nome del sito, senza «www.». Se non è un indirizzo, resta com'è. */
export function sitoDi(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

const fallito = (passo: ToolTrace): boolean => passo.label.includes('non riuscita')

/** Le pagine lette davvero, una per sito: sono le targhette sopra la risposta. */
export function pagineLette(passi: ToolTrace[]): { sito: string; url: string }[] {
  const viste = new Map<string, string>()
  for (const passo of passi) {
    if (passo.name !== 'fetch_page' || fallito(passo)) continue
    // Le chat più vecchie non hanno le fonti: l'indirizzo è la prima riga del dettaglio.
    const url = passo.sources?.[0]?.url || passo.detail.split('\n')[0] || ''
    if (!url.startsWith('http')) continue
    const sito = sitoDi(url)
    if (!viste.has(sito)) viste.set(sito, url)
  }
  return [...viste].map(([sito, url]) => ({ sito, url }))
}

/** La riga che resta sopra la risposta. Le chat di prima non hanno i secondi. */
export function riassuntoLavoro(
  passi: ToolTrace[],
  pensiero: boolean,
  secondi: number | undefined,
  testi: { ragionamento: string; ragionato: (secondi: number) => string }
): string {
  const ragionato = pensiero ? (secondi ? testi.ragionato(secondi) : testi.ragionamento) : ''
  return [ragionato, passi.length ? riassuntoPassi(passi) : ''].filter(Boolean).join(' · ')
}

/** Il titolo che riassume i passi, quando la risposta è finita. */
export function riassuntoPassi(passi: ToolTrace[]): string {
  const lette = pagineLette(passi).length
  if (lette) return lette === 1 ? 'Ho letto 1 pagina' : `Ho letto ${lette} pagine`
  const ricerche = passi.filter((passo) => passo.name !== 'calcola')
  if (!ricerche.length) return 'Ho fatto i conti'
  return ricerche.every(fallito) ? 'La ricerca non è riuscita' : 'Ho cercato in rete'
}
