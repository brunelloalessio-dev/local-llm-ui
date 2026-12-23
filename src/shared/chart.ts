import { CHART_NAME_MAX, CHART_POINTS_MAX, CHART_TITLE_MAX } from './limits'
import { boundedText, isObject, oneLine } from './validate'

/** How the data is drawn. The words are the ones the model writes in the block. */
export type ChartKind = 'barre' | 'linee' | 'torta'

/** One point of a chart. */
export type ChartPoint = { name: string; value: number }

/** A chart the model described as data. Fioca draws it; nothing the model wrote is ever run. */
export type Chart = { kind: ChartKind; title: string; points: ChartPoint[] }

export const CHART_KINDS: readonly ChartKind[] = ['barre', 'linee', 'torta']

/**
 * A number the model wrote: a real number, or a text such as «1.234,5».
 *
 * @param value - not trusted
 * @returns the number, or null when it is not one
 */
export function readNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const text = boundedText(value, 40).replace(/[€%\s]/g, '')
  // «1.234,5» (Italian) and «1,234.5» both read; a lone comma is the decimal one.
  const normal = /,\d{1,2}$/.test(text) ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '')
  const parsed = Number(normal)
  return normal !== '' && Number.isFinite(parsed) ? parsed : null
}

/**
 * Reads the text of a «grafico» block of a reply.
 *
 * @param source - the JSON the model wrote: `{"tipo":"barre","titolo":"…","dati":[{"nome":"…","valore":1}]}`
 * @returns the cleaned chart, or null when it cannot be drawn
 * @example parseChart('{"tipo":"barre","dati":[{"nome":"A","valore":2}]}') // { kind: 'barre', title: '', points: [...] }
 */
export function parseChart(source: string): Chart | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed) || !Array.isArray(parsed.dati)) return null
  const kind = CHART_KINDS.find((candidate) => candidate === parsed.tipo)
  if (!kind) return null
  const points: ChartPoint[] = []
  for (const row of parsed.dati) {
    if (!isObject(row)) continue
    const name = oneLine(row.nome, CHART_NAME_MAX)
    const value = readNumber(row.valore)
    if (name && value !== null) points.push({ name, value })
    if (points.length === CHART_POINTS_MAX) break
  }
  if (!points.length) return null
  // A pie shows shares of a positive whole: without one there is nothing to draw.
  if (kind === 'torta' && points.reduce((sum, point) => sum + Math.max(0, point.value), 0) <= 0) return null
  return { kind, title: oneLine(parsed.titolo, CHART_TITLE_MAX), points }
}

/**
 * The data as text to paste in a spreadsheet: name, tab, value, one point a line.
 *
 * @param chart - the chart
 * @returns the text
 */
export function chartAsCsv(chart: Chart): string {
  return chart.points.map((point) => `${point.name}\t${point.value}`).join('\n')
}
