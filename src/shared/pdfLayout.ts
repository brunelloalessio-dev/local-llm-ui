/**
 * The titles, lists, tables and paragraphs of a PDF, from where its words are and how large: a PDF does not say what they
 * are. Logic only.
 */

/** A piece of text on a page. `y` grows upwards, as in a PDF. */
export type PlacedText = { text: string; x: number; y: number; size: number; width: number }

type Cell = { x: number; end: number; text: string }
type Line = { y: number; size: number; cells: Cell[] }

/** Between two pieces, in sizes of the letters: from here on there is a space, and from here on another column. */
const SPACE = 0.15
const COLUMN = 1.8
const BULLET = /^[•◦▪‣●○·*–-]\s+/

/** The lines of a page, from the top, with the pieces far from each other kept apart. */
function linesOf(page: PlacedText[]): Line[] {
  const lines: { y: number; size: number; pieces: PlacedText[] }[] = []
  for (const piece of page.filter(({ text }) => text.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const last = lines.at(-1)
    if (last && Math.abs(last.y - piece.y) < Math.max(last.size, piece.size) * 0.4) {
      last.pieces.push(piece)
      last.size = Math.max(last.size, piece.size)
    } else lines.push({ y: piece.y, size: piece.size, pieces: [piece] })
  }
  return lines.map(({ y, size, pieces }) => {
    const cells: Cell[] = []
    for (const { x, width, text } of pieces.sort((a, b) => a.x - b.x)) {
      const cell = cells.at(-1)
      const gap = cell ? x - cell.end : Infinity
      if (!cell || gap > size * COLUMN) cells.push({ x, end: x + width, text })
      else {
        cell.text += (gap > size * SPACE && !cell.text.endsWith(' ') ? ' ' : '') + text
        cell.end = x + width
      }
    }
    return { y, size, cells: cells.map((cell) => ({ ...cell, text: cell.text.replace(/\s+/g, ' ').trim() })) }
  })
}

/** A page written in two columns is read one after the other, and not across. */
function inOrder(lines: Line[]): Line[] {
  const two = lines.filter(({ cells }) => cells.length === 2)
  const long = two.filter(({ cells }) => cells.every(({ text }) => text.length > 25))
  if (long.length < 8 || long.length < lines.length * 0.5) return lines
  const middle = Math.min(...long.map(({ cells }) => cells[1].x)) - 1
  // Only the lines one after the other that stay in their column: a line across the page closes the two above it.
  const across = ({ cells }: Line) => cells.some(({ x, end }) => x < middle && end > middle + 1)
  const blocks: Line[][] = [[]]
  for (const line of lines) {
    if (across(line)) blocks.push([line], [])
    else blocks[blocks.length - 1].push(line)
  }
  const side = (block: Line[], right: boolean) =>
    block.flatMap((line) => {
      const cells = line.cells.filter(({ x }) => x >= middle === right)
      return cells.length ? [{ ...line, cells }] : []
    })
  return blocks.flatMap((block) =>
    block.length === 1 && across(block[0]) ? block : [...side(block, false), ...side(block, true)]
  )
}

/** The size most of the text has. */
function bodySize(lines: Line[]): number {
  const counts = new Map<number, number>()
  for (const { size, cells } of lines) {
    const key = Math.round(size * 2) / 2
    counts.set(key, (counts.get(key) ?? 0) + cells.reduce((sum, { text }) => sum + text.length, 0))
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}

/** How many of the lines from here on make a table: at least two, with as many cells. */
function tableFrom(lines: Line[], at: number): number {
  const count = lines[at].cells.length
  if (count < 2) return 0
  let end = at
  while (lines[end]?.cells.length === count) end += 1
  return end - at >= 2 ? end - at : 0
}

/**
 * The text of a PDF as Markdown.
 *
 * @param pages - the words of each page, with their place
 * @returns titles, lists, tables and paragraphs, with an empty line between blocks; the numbers of the pages are left out
 */
export function pdfMarkdown(pages: PlacedText[][]): string {
  const all = pages.map((page) => inOrder(linesOf(page)))
  const body = bodySize(all.flat())
  const blocks: string[] = []
  for (const page of all) {
    // The number of the page, alone at the bottom.
    const lines = page.filter(
      (line, at) =>
        at < page.length - 1 ||
        !/^(?:pag\w*\.?\s*)?\d+(?:\s*(?:\/|di|of)\s*\d+)?$/i.test(line.cells.map(({ text }) => text).join(' '))
    )
    let open: { kind: 'text' | 'list'; y: number; text: string } | null = null
    const close = () => {
      if (open) blocks.push(open.text)
      open = null
    }
    for (let at = 0; at < lines.length; at += 1) {
      const { y, size, cells } = lines[at]
      const rows = tableFrom(lines, at)
      if (rows) {
        close()
        const [head, ...rest] = lines
          .slice(at, at + rows)
          .map((line) => `| ${line.cells.map(({ text }) => text.replace(/\|/g, '/')).join(' | ')} |`)
        blocks.push([head, `|${' --- |'.repeat(cells.length)}`, ...rest].join('\n'))
        at += rows - 1
        continue
      }
      const text = cells.map((cell) => cell.text).join('  ')
      if (size >= body * 1.15 && text.length < 140) {
        close()
        blocks.push(`${size >= body * 1.5 ? '#' : '##'} ${text}`)
        continue
      }
      const before = open as { kind: 'text' | 'list'; y: number; text: string } | null
      const near = before !== null && before.y - y > 0 && before.y - y < size * 1.75
      if (BULLET.test(text)) {
        const item = `- ${text.replace(BULLET, '')}`
        if (before?.kind === 'list' && near) open = { kind: 'list', y, text: `${before.text}\n${item}` }
        else {
          close()
          open = { kind: 'list', y, text: item }
        }
      } else if (before && near && !/^\d+[.)]\s/.test(text)) {
        // A word cut at the end of the line is put together again.
        const joined = /\p{L}-$/u.test(before.text) && /^\p{Ll}/u.test(text)
        open = { ...before, y, text: joined ? before.text.slice(0, -1) + text : `${before.text} ${text}` }
      } else {
        close()
        open = { kind: 'text', y, text }
      }
    }
    close()
  }
  return blocks.join('\n\n')
}
