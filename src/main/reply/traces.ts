import { calcola } from '../../shared/calcolatrice'
import type { ToolTrace } from '../../shared/types'
import type { ToolPayload } from '../tools'

export function traceFrom(name: 'web_search' | 'fetch_page', args: Record<string, unknown>, payload: ToolPayload): ToolTrace {
  if (payload.error) {
    const subject = name === 'web_search' ? String(args.query || 'ricerca') : String(args.url || 'pagina')
    return {
      id: crypto.randomUUID(),
      name,
      label: name === 'web_search' ? `Ricerca non riuscita: ${subject}` : `Lettura non riuscita: ${subject}`,
      detail: payload.error
    }
  }
  if (name === 'web_search') {
    const query = payload.query || String(args.query || '')
    const results = payload.results || []
    const lines = results.map((result, index) => {
      const title = result.title || result.url || 'Senza titolo'
      const quando = [result.source, result.date].filter(Boolean).join(' · ')
      return [`${index + 1}. ${title}`, quando, result.url, result.snippet].filter(Boolean).join('\n')
    })
    if (payload.nota) lines.push(payload.nota)
    if (!lines.length) lines.push('Nessun risultato.')
    return {
      id: crypto.randomUUID(),
      name,
      label: `Ho cercato: ${query || 'query vuota'}`,
      detail: lines.join('\n\n'),
      sources: fonti(results)
    }
  }
  const url = payload.url || String(args.url || '')
  let host = url
  try {
    host = new URL(url).hostname
  } catch {
    /* url già usato come etichetta */
  }
  const preview = (payload.content || '').slice(0, 700)
  return {
    id: crypto.randomUUID(),
    name,
    label: `Ho letto: ${payload.title || host}`,
    detail: [url, preview].filter(Boolean).join('\n\n'),
    sources: fonti([{ title: payload.title || host, url }])
  }
}

/** Il conto si mostra tra i passi, così chi legge può controllare i numeri entrati. */
export function contoFatto(args: Record<string, unknown>): { risposta: string; trace: ToolTrace } {
  const espressione = String(args.espressione ?? '').trim()
  const conto = calcola(espressione)
  const breve = espressione.length > 60 ? `${espressione.slice(0, 60)}…` : espressione
  return {
    risposta: JSON.stringify(conto),
    trace: {
      id: crypto.randomUUID(),
      name: 'calcola',
      label: 'errore' in conto ? `Conto da rifare: ${breve}` : `Ho calcolato: ${breve}`,
      detail: 'errore' in conto ? conto.errore : `${espressione}\n= ${conto.risultato}`
    }
  }
}

export function fonti(results: { title?: string; url?: string }[]): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  for (const result of results) {
    const url = (result.url || '').trim()
    if (!url.startsWith('http') || seen.has(url)) continue
    seen.add(url)
    out.push({ title: (result.title || url).trim(), url })
  }
  return out
}
