// The two marks on a passage redone in place: faint while the model writes it, underlined once it is in.
// They use the CSS Custom Highlight API, which colours text without touching the page that React draws.

/** The passage being written again. Styled in `chat.css`. */
export const PASSAGE_WORKING = 'passage-working'
/** The new passage, until «Va bene» or «Annulla». Styled in `chat.css`. */
export const PASSAGE_DONE = 'passage-done'

/** The elements that start a new line of text: between two of them the screen puts a break. */
const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, pre, td, th, blockquote'

/** @returns the registry of the highlights, or null in a browser that has none (Safari before 17.2) */
function registry(): HighlightRegistry | null {
  return typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined' ? CSS.highlights : null
}

/**
 * Puts a mark on a range of the page, or takes it away.
 *
 * @param name - `PASSAGE_WORKING` or `PASSAGE_DONE`
 * @param range - the text to mark; null takes the mark away
 */
export function markPassage(name: string, range: Range | null): void {
  const marks = registry()
  if (!marks) return
  if (range) marks.set(name, new Highlight(range))
  else marks.delete(name)
}

/**
 * Where a mark is on the screen, to put the buttons under it.
 *
 * @param name - the mark
 * @returns the box of its last line, or null if there is no mark or it is not on the page
 */
export function markBox(name: string): DOMRect | null {
  const mark = registry()?.get(name)
  if (!mark) return null
  for (const range of mark) {
    const lines = (range as Range).getClientRects()
    const last = lines[lines.length - 1]
    if (last && last.width > 0) return last
  }
  return null
}

/**
 * Finds text as the screen shows it inside an element, whitespace counted as one space.
 *
 * @param root - where to look
 * @param shown - the text, with whitespace already collapsed
 * @returns a range over it, or null if it is not there
 */
export function findShown(root: Element, shown: string): Range | null {
  if (!shown) return null
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let text = ''
  const at: Array<{ node: Text; offset: number }> = []
  let previous: { node: Text; block: Element | null } | null = null
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const block = node.parentElement?.closest(BLOCKS) ?? null
    // Two blocks (two items of a list) read as two words, as in the selection; a bold inside a word does not.
    if (previous && previous.block !== block && text !== '' && !text.endsWith(' ')) {
      text += ' '
      at.push({ node: previous.node, offset: previous.node.data.length })
    }
    for (let offset = 0; offset < node.data.length; offset += 1) {
      const space = /\s/.test(node.data[offset])
      if (space && (text === '' || text.endsWith(' '))) continue
      text += space ? ' ' : node.data[offset]
      at.push({ node, offset })
    }
    previous = { node, block }
  }
  const first = text.indexOf(shown)
  if (first < 0) return null
  const start = at[first]
  const end = at[first + shown.length - 1]
  const range = document.createRange()
  range.setStart(start.node, start.offset)
  range.setEnd(end.node, end.offset + 1)
  return range
}
