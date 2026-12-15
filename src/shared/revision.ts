/**
 * A text revised by the model («make it more formal», «fix the mistakes»). The model gives the
 * whole new text; the app compares it with the original word by word and shows the differences in
 * a panel, where each change is accepted or rejected. Nothing leaves the chat: it only needs a click
 * to decide, and the final text is copied or saved from the panel.
 */
import { REVISION_CHARS_MAX, REVISION_DIFF_CELLS_MAX } from './limits'

/** The name of the tool the model calls. */
export const REVISION_TOOL = 'proponi_revisione'

/** What the person decided about one change. */
export type RevisionDecision = 'pending' | 'accepted' | 'rejected'

/** The revision as it is saved on the answer that proposed it. */
export type RevisionOnMessage = {
  /** The name of the document, or a short title. */
  name: string
  original: string
  revised: string
  /** One entry per change, in the order they appear in the text. */
  decisions: RevisionDecision[]
}

/** A piece of the comparison: text that stayed, or a change with what goes out and what comes in. */
export type RevisionPart = { kind: 'same'; text: string } | { kind: 'change'; index: number; del: string; ins: string }

/**
 * Cuts a text into words and the spaces between them, so that joining the pieces gives the text back.
 *
 * @param text - the text
 * @returns the pieces
 */
function tokens(text: string): string[] {
  return text.match(/\s+|[^\s]+/g) ?? []
}

/**
 * The longest common run of pieces, as pairs of positions.
 *
 * @param a - the pieces of the first text
 * @param b - the pieces of the second text
 * @returns the matches in order, or null when the texts are too different to compare cheaply
 */
function commonPieces(a: string[], b: string[]): [number, number][] | null {
  if ((a.length + 1) * (b.length + 1) > REVISION_DIFF_CELLS_MAX) return null
  const width = b.length + 1
  const table = new Uint32Array((a.length + 1) * width)
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1)
      table[i * width + j] =
        a[i] === b[j]
          ? table[(i + 1) * width + j + 1] + 1
          : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
  const pairs: [number, number][] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j])
      i += 1
      j += 1
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) i += 1
    else j += 1
  }
  return pairs
}

/**
 * Compares two texts word by word. Changes that touch each other become one.
 *
 * @param original - the text before
 * @param revised - the text after
 * @returns the parts in order; joining the `same` and `del` texts gives the original, the `same` and `ins` ones the revised
 * @example diffParts('a b c', 'a x c') // same 'a ', change b→x, same ' c'
 */
export function diffParts(original: string, revised: string): RevisionPart[] {
  const a = tokens(original)
  const b = tokens(revised)
  // What the two texts share at the start and at the end is not compared: most revisions keep most of the text.
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1
    endB -= 1
  }
  const middleA = a.slice(start, endA)
  const middleB = b.slice(start, endB)
  const common = commonPieces(middleA, middleB) ?? []
  const parts: RevisionPart[] = []
  /** Adds an unchanged piece to the result. */
  const pushSame = (text: string) => {
    if (!text) return
    const last = parts[parts.length - 1]
    if (last?.kind === 'same') last.text += text
    else parts.push({ kind: 'same', text })
  }
  /** Adds a piece that was removed and replaced. */
  const pushChange = (del: string, ins: string) => {
    if (del || ins) parts.push({ kind: 'change', index: 0, del, ins })
  }
  pushSame(a.slice(0, start).join(''))
  let i = 0
  let j = 0
  for (const [matchA, matchB] of common) {
    pushChange(middleA.slice(i, matchA).join(''), middleB.slice(j, matchB).join(''))
    pushSame(middleA[matchA])
    i = matchA + 1
    j = matchB + 1
  }
  pushChange(middleA.slice(i).join(''), middleB.slice(j).join(''))
  pushSame(a.slice(endA).join(''))
  // Numbered in the order they appear: the decisions of the panel are kept by this number.
  let count = 0
  for (const part of parts) if (part.kind === 'change') part.index = count++
  return parts
}

/**
 * How many changes the revision has.
 *
 * @param revision - the revision
 * @returns the number of changes
 */
export function changeCount(revision: Pick<RevisionOnMessage, 'original' | 'revised'>): number {
  return diffParts(revision.original, revision.revised).filter((part) => part.kind === 'change').length
}

/**
 * The text with the accepted changes in and the others out. A change not decided yet stays out:
 * the text is never changed by something nobody looked at.
 *
 * @param revision - the revision
 * @returns the final text
 */
export function finalText(revision: RevisionOnMessage): string {
  return diffParts(revision.original, revision.revised)
    .map((part) =>
      part.kind === 'same' ? part.text : revision.decisions[part.index] === 'accepted' ? part.ins : part.del
    )
    .join('')
}

/**
 * Reads what the model asked for, which is not trusted.
 *
 * @param args - the arguments of the call
 * @param original - the text the revision starts from, found by the app
 * @param name - the name to show
 * @returns the revision, or why it was refused
 */
export function revisionFromArgs(
  args: Record<string, unknown>,
  original: string,
  name: string
): { revision: RevisionOnMessage } | { errore: string } {
  const revised = typeof args.testo === 'string' ? args.testo.replace(/\s+$/, '') : ''
  if (!revised.trim()) return { errore: 'testo è vuoto: scrivi il testo rivisto per intero' }
  if (revised.length > REVISION_CHARS_MAX || original.length > REVISION_CHARS_MAX)
    return { errore: 'il testo è troppo lungo per una revisione: lavoraci a pezzi' }
  const revision = { name, original: original.replace(/\s+$/, ''), revised, decisions: [] as RevisionDecision[] }
  const count = changeCount(revision)
  if (count === 0) return { errore: 'il testo rivisto è uguale all’originale: non c’è niente da cambiare' }
  revision.decisions = Array.from({ length: count }, () => 'pending' as const)
  return { revision }
}

/**
 * Sets one decision, or all of them.
 *
 * @param revision - the revision
 * @param index - the change, or -1 for all
 * @param decision - what was decided
 * @returns the revision with the new decisions
 */
export function decide(revision: RevisionOnMessage, index: number, decision: RevisionDecision): RevisionOnMessage {
  const decisions = revision.decisions.map((old, at) => (index === -1 || at === index ? decision : old))
  return { ...revision, decisions }
}
