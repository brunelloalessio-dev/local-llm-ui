import type { ToolTrace } from './types'

/**
 * The site name, without «www.». If it is not an address, it stays as it is.
 *
 * @example siteOf('https://www.example.org/a') // 'example.org'
 */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

/** True for a step that failed. ! It relies on the wording of the label, saved in chats. */
const failed = (step: ToolTrace): boolean => step.label.includes('non riuscita')

/**
 * The pages actually read, one per site: they are the tags above the answer.
 *
 * @param steps The tool steps of an answer.
 */
export function pagesRead(steps: ToolTrace[]): { sito: string; url: string }[] {
  const seen = new Map<string, string>()
  for (const step of steps) {
    if (step.name !== 'fetch_page' || failed(step)) continue
    // Older chats have no sources: the address is the first line of the detail.
    const url = step.sources?.[0]?.url || step.detail.split('\n')[0] || ''
    if (!url.startsWith('http')) continue
    const site = siteOf(url)
    if (!seen.has(site)) seen.set(site, url)
  }
  return [...seen].map(([site, url]) => ({ sito: site, url }))
}

/**
 * The line that stays above the answer. Older chats have no seconds.
 *
 * @param steps The tool steps.
 * @param thought The model showed its reasoning.
 * @param seconds Time spent reasoning, if known.
 * @param texts Words in the interface language.
 * @returns The two parts joined, or ''.
 */
export function workSummary(
  steps: ToolTrace[],
  thought: boolean,
  seconds: number | undefined,
  texts: { ragionamento: string; ragionato: (seconds: number) => string }
): string {
  const reasoned = thought ? (seconds ? texts.ragionato(seconds) : texts.ragionamento) : ''
  return [reasoned, steps.length ? stepsSummary(steps) : ''].filter(Boolean).join(' · ')
}

/**
 * The title summing up the steps, once the answer is finished.
 *
 * @param steps The tool steps.
 * @returns A short sentence in Italian.
 */
export function stepsSummary(steps: ToolTrace[]): string {
  const read = pagesRead(steps).length
  if (read) return read === 1 ? 'Ho letto 1 pagina' : `Ho letto ${read} pagine`
  const searches = steps.filter((step) => step.name !== 'calcola')
  if (!searches.length) return 'Ho fatto i conti'
  return searches.every(failed) ? 'La ricerca non è riuscita' : 'Ho cercato in rete'
}
