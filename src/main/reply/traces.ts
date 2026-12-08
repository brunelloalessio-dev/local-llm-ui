import { calculate } from '../../shared/calculator'
import type { ToolTrace } from '../../shared/types'
import type { ToolPayload } from '../tools'
import { computerTexts } from '../language'

/**
 * Turns the result of a web tool into the step shown above the answer.
 *
 * @param name - which tool ran
 * @param args - what the model asked for
 * @param payload - what the tool returned, or its error
 * @returns the label, detail and sources of the step
 */
export function traceFrom(
  name: 'web_search' | 'fetch_page',
  args: Record<string, unknown>,
  payload: ToolPayload
): ToolTrace {
  const texts = computerTexts().activity
  if (payload.error) {
    const subject = name === 'web_search' ? String(args.query || texts.search) : String(args.url || texts.page)
    return {
      id: crypto.randomUUID(),
      name,
      label: name === 'web_search' ? texts.searchFailed(subject) : texts.readFailed(subject),
      failed: true,
      detail: payload.error
    }
  }
  if (name === 'web_search') {
    const query = payload.query || String(args.query || '')
    const results = payload.results || []
    const lines = results.map((result, index) => {
      const title = result.title || result.url || texts.untitled
      const when = [result.source, result.date].filter(Boolean).join(' · ')
      return [`${index + 1}. ${title}`, when, result.url, result.snippet].filter(Boolean).join('\n')
    })
    if (payload.nota) lines.push(payload.nota)
    if (!lines.length) lines.push(texts.noResults)
    return {
      id: crypto.randomUUID(),
      name,
      label: texts.searched(query || texts.emptyQuery),
      detail: lines.join('\n\n'),
      sources: sourcesFrom(results)
    }
  }
  const url = payload.url || String(args.url || '')
  let host = url
  try {
    host = new URL(url).hostname
  } catch {
    /* the url is already the label */
  }
  const preview = (payload.content || '').slice(0, 700)
  return {
    id: crypto.randomUUID(),
    name,
    label: texts.read(payload.title || host),
    detail: [url, preview].filter(Boolean).join('\n\n'),
    sources: sourcesFrom([{ title: payload.title || host, url }])
  }
}

/**
 * Runs the calculator for the model. The sum is shown among the steps, so the reader can
 * check which numbers went in.
 *
 * @param args - expects `espressione`
 * @returns `risposta` for the model (JSON) and `trace` for the screen
 */
export function runCalculation(args: Record<string, unknown>): { risposta: string; trace: ToolTrace } {
  const expression = String(args.espressione ?? '').trim()
  const calculation = calculate(expression, computerTexts().errors)
  const short = expression.length > 60 ? `${expression.slice(0, 60)}…` : expression
  return {
    risposta: JSON.stringify(calculation),
    trace: {
      id: crypto.randomUUID(),
      name: 'calcola',
      label:
        'errore' in calculation ? computerTexts().activity.wrongSum(short) : computerTexts().activity.calculated(short),
      detail: 'errore' in calculation ? calculation.errore : `${expression}\n= ${calculation.risultato}`
    }
  }
}

/**
 * The sources of a step: web links only, without duplicates.
 *
 * @param results - titles and addresses as the tool returned them
 * @returns each address once, with a title (the address if there is none)
 */
export function sourcesFrom(results: { title?: string; url?: string }[]): { title: string; url: string }[] {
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
