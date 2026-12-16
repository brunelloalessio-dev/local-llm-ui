import { attributeOf } from './docx'
import { xmlPieces } from './xml'

/** Most series and points read from one chart: enough to say what it shows. */
const SERIES_MAX = 10
const POINTS_MAX = 60

/** One series of a chart: its name and the value at each category. */
type Series = { name: string; categories: string[]; values: string[] }

/**
 * What a chart shows, in words, from the numbers the file keeps next to it (Word and Excel save a copy of
 * them in the chart): title, then each series with its values by category.
 *
 * @param xml - the content of a `charts/chartN.xml`
 * @returns one line, empty when the chart has neither a title nor numbers
 * @example chartText(xml) // 'Grafico «Spese 2026»: Gen 120 · Feb 90'
 */
export function chartText(xml: string): string {
  let title = ''
  const series: Series[] = []
  let current: Series | null = null
  let titleDepth = 0
  let part: 'tx' | 'cat' | 'val' | null = null
  let point = 0
  let reading = false
  for (const piece of xmlPieces(xml)) {
    if (piece.kind === 'text') {
      if (titleDepth && reading && !current) title += piece.text
      else if (current && reading && part === 'tx') current.name += piece.text
      else if (current && reading && part && point < POINTS_MAX) {
        const list = part === 'cat' ? current.categories : current.values
        list[point] = (list[point] ?? '') + piece.text
      }
      continue
    }
    const open = piece.kind === 'open'
    if (piece.name === 'title') titleDepth += open ? 1 : -1
    else if (piece.name === 't' || piece.name === 'v') reading = open
    else if (piece.name === 'ser') {
      if (open) current = { name: '', categories: [], values: [] }
      else if (current && series.length < SERIES_MAX) series.push(current)
      if (!open) current = null
    } else if (current && (piece.name === 'tx' || piece.name === 'cat' || piece.name === 'val')) {
      part = open ? piece.name : null
    } else if (piece.name === 'pt' && open) point = Number(attributeOf(piece, 'idx')) || 0
  }
  const lines = series
    .filter((item) => item.values.some(Boolean))
    .map((item) => {
      const pairs = item.values
        .map((value, index) => (value ? `${item.categories[index] ?? index + 1} ${value}`.trim() : ''))
        .filter(Boolean)
        .join(' · ')
      return series.length > 1 && item.name ? `serie «${item.name.trim()}»: ${pairs}` : pairs
    })
  if (!title.trim() && !lines.length) return ''
  const head = title.trim() ? `Grafico «${title.replace(/\s+/g, ' ').trim()}»` : 'Grafico'
  return lines.length ? `${head}: ${lines.join('; ')}` : head
}
