/**
 * What the model would change in a text, word by word and one change at a time: how the changes are found, how they are
 * shown inside the text, and how each one is accepted or not. Logic only.
 */
import { diffArrays } from 'diff'
import { WRITING_PAIRS_MAX } from './limits'
import { readWriting, tidyRuns, wordsOf, writeWriting, type WritingBlock, type WritingRun } from './writing'

/** Two paragraphs with fewer words in common than this are not the same one written better. */
const SAME_PARAGRAPH = 0.4

/** Where a block of the first text ended up in the second: in both, only before, or only after. */
type Step = { a?: number; b?: number }

const keyOf = (block: WritingBlock): string => writeWriting([block])

/** How alike two blocks are, from 0 to 1, by the words they share. */
function likeness(a: WritingBlock, b: WritingBlock): number {
  if (a.kind !== b.kind) return 0
  const words = (block: WritingBlock) =>
    wordsOf(block)
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  const [before, after] = [words(a), words(b)]
  if (!before.length || !after.length) return 0
  const left = new Map<string, number>()
  for (const word of before) left.set(word, (left.get(word) ?? 0) + 1)
  let shared = 0
  for (const word of after)
    if (left.get(word)) {
      shared += 1
      left.set(word, left.get(word)! - 1)
    }
  return (2 * shared) / (before.length + after.length)
}

/**
 * Finds which blocks of a stretch are the same paragraph written again, keeping their order.
 *
 * @param a - the blocks before
 * @param b - the blocks after
 * @returns the pairs, by position
 */
function pairs(a: WritingBlock[], b: WritingBlock[]): [number, number][] {
  if (!a.length || !b.length || a.length * b.length > WRITING_PAIRS_MAX) return []
  const alike = a.map((before) => b.map((after) => likeness(before, after)))
  const best = Array.from({ length: a.length + 1 }, () => Array.from({ length: b.length + 1 }, () => 0))
  const gain = (i: number, j: number) => (alike[i][j] >= SAME_PARAGRAPH ? alike[i][j] + best[i + 1][j + 1] : -1)
  for (let i = a.length - 1; i >= 0; i -= 1)
    for (let j = b.length - 1; j >= 0; j -= 1) best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], gain(i, j))
  const out: [number, number][] = []
  let [i, j] = [0, 0]
  while (i < a.length && j < b.length) {
    if (gain(i, j) > 0 && gain(i, j) === best[i][j]) out.push([i++, j++])
    else if (best[i + 1][j] >= best[i][j + 1]) i += 1
    else j += 1
  }
  return out
}

/** Follows each block from one text to the other, in order. */
function follow(a: WritingBlock[], b: WritingBlock[]): Step[] {
  const steps: Step[] = []
  let [i, j] = [0, 0]
  let [gone, come]: [number[], number[]] = [[], []]
  /** Closes a stretch that differs: the paragraphs written again go together, the others alone. */
  const close = () => {
    const found = pairs(
      gone.map((at) => a[at]),
      come.map((at) => b[at])
    )
    let [left, right] = [0, 0]
    for (const [x, y] of [...found, [gone.length, come.length]]) {
      while (left < x) steps.push({ a: gone[left++] })
      while (right < y) steps.push({ b: come[right++] })
      if (x < gone.length) steps.push({ a: gone[left++], b: come[right++] })
    }
    ;[gone, come] = [[], []]
  }
  for (const part of diffArrays(a.map(keyOf), b.map(keyOf))) {
    if (part.removed) for (let n = 0; n < part.count!; n += 1) gone.push(i++)
    else if (part.added) for (let n = 0; n < part.count!; n += 1) come.push(j++)
    else {
      close()
      for (let n = 0; n < part.count!; n += 1) steps.push({ a: i++, b: j++ })
    }
  }
  close()
  return steps
}

/** Cuts runs into words and the spaces between them, each with its look. */
const wordRuns = (runs: WritingRun[]): WritingRun[] =>
  runs.flatMap((run) => (run.text.match(/\s+|\S+/g) ?? []).map((text) => ({ ...run, text })))

/** Marks some runs as one change. */
const mark = (runs: WritingRun[], id: number, kind: 'ins' | 'del'): WritingRun[] =>
  runs.map((run) => ({ ...run, change: { id, kind } }))

/** Whether what stayed between two changes is too little to part them: a space, or one short word. */
const thin = (runs: WritingRun[]): boolean => {
  const text = runs.map((run) => run.text).join('')
  return !text.includes('\n') && /^\s*(?:\S{1,3}\s+)?$/.test(text)
}

/**
 * The words of a paragraph with what goes out and what comes in, one next to the other.
 *
 * @param a - the paragraph before
 * @param b - the paragraph after
 * @param next - gives the number of the next change
 * @returns the runs of both
 */
function markWords(a: WritingRun[], b: WritingRun[], next: () => number): WritingRun[] {
  const parts: { same: WritingRun[]; del: WritingRun[]; ins: WritingRun[] }[] = []
  const compared = diffArrays(wordRuns(a), wordRuns(b), {
    comparator: (x, y) => x.text === y.text && x.bold === y.bold && x.italic === y.italic
  })
  for (const part of compared) {
    const last = parts[parts.length - 1]
    if (!part.added && !part.removed) parts.push({ same: part.value, del: [], ins: [] })
    else {
      // What stayed carries the change that follows it.
      const target = last ?? { same: [], del: [], ins: [] }
      if (!last) parts.push(target)
      ;(part.removed ? target.del : target.ins).push(...part.value)
    }
  }
  const joined: typeof parts = []
  for (const part of parts) {
    const last = joined[joined.length - 1]
    if (last && last.del.length + last.ins.length && part.del.length + part.ins.length && thin(part.same)) {
      last.del.push(...part.same, ...part.del)
      last.ins.push(...part.same, ...part.ins)
    } else joined.push({ same: part.same, del: [...part.del], ins: [...part.ins] })
  }
  return tidyRuns(
    joined.flatMap(({ same, del, ins }) => {
      if (!del.length && !ins.length) return same
      const id = next()
      // The space both end with stayed: struck out and written again it would only be in the way.
      const kept = del.at(-1)?.text.trim() === '' && del.at(-1)?.text === ins.at(-1)?.text ? ins.slice(-1) : []
      const [out, into] = kept.length ? [del.slice(0, -1), ins.slice(0, -1)] : [del, ins]
      return [...same, ...mark(out, id, 'del'), ...mark(into, id, 'ins'), ...kept]
    })
  )
}

/**
 * Shows inside a text what would change. A paragraph written again shows its words; one that goes and the one that
 * takes its place are a single change.
 *
 * @param text - the text now
 * @param revised - the text the model would leave
 * @returns the blocks, the changes numbered in the order they appear
 */
export function markChanges(text: string, revised: string): WritingBlock[] {
  const [a, b] = [readWriting(text), readWriting(revised)]
  let count = 0
  const next = () => count++
  const out: WritingBlock[] = []
  let gone: WritingBlock[] = []
  let come: WritingBlock[] = []
  const close = () => {
    for (let at = 0; at < Math.max(gone.length, come.length); at += 1) {
      const id = next()
      if (gone[at]) out.push({ kind: gone[at].kind, runs: mark(gone[at].runs, id, 'del') })
      if (come[at]) out.push({ kind: come[at].kind, runs: mark(come[at].runs, id, 'ins') })
    }
    ;[gone, come] = [[], []]
  }
  for (const step of follow(a, b)) {
    const [before, after] = [step.a === undefined ? null : a[step.a], step.b === undefined ? null : b[step.b]]
    if (before && after) {
      close()
      out.push(
        keyOf(before) === keyOf(after) ? before : { kind: before.kind, runs: markWords(before.runs, after.runs, next) }
      )
    } else if (before) {
      // An empty paragraph has no words to strike out: it stays where it is.
      if (before.runs.length) gone.push(before)
      else {
        close()
        out.push(before)
      }
    } else if (after?.runs.length) come.push(after)
  }
  close()
  // A sheet still empty: the first proposal does not start under a blank line.
  return a.some((block) => block.runs.length) ? out : out.filter((block) => block.runs.length)
}

/**
 * How many changes wait for a decision.
 *
 * @param blocks - the text
 * @returns the number of changes
 */
export const changesIn = (blocks: WritingBlock[]): number =>
  new Set(blocks.flatMap((block) => block.runs.flatMap((run) => (run.change ? [run.change.id] : [])))).size

/**
 * Decides a change, or all of them. A paragraph left without words by the decision goes away; what the person wrote
 * inside a change is theirs, and stays either way.
 *
 * @param blocks - the text
 * @param id - the change, or null for all
 * @param accept - whether it goes in
 * @returns the text after
 */
export function settle(blocks: WritingBlock[], id: number | null, accept: boolean): WritingBlock[] {
  const out: WritingBlock[] = []
  for (const block of blocks) {
    const touched = (run: WritingRun) => run.change !== undefined && (id === null || run.change.id === id)
    if (!block.runs.some(touched)) {
      out.push(block)
      continue
    }
    const runs = tidyRuns(
      block.runs.flatMap((run) => {
        if (!touched(run)) return [run]
        const { change, ...plain } = run
        return (change!.kind === 'ins') === accept ? [plain] : []
      })
    )
    if (runs.length) out.push({ kind: block.kind, runs })
  }
  return out
}

/** The text as it is until someone decides: without what would come in. */
export const textNow = (blocks: WritingBlock[]): string => writeWriting(settle(blocks, null, false))

/** The text as it would be with every change. */
export const textThen = (blocks: WritingBlock[]): string => writeWriting(settle(blocks, null, true))

/**
 * Carries a proposal over to a text that changed while the model was writing. Where the person wrote, their words win.
 *
 * @param base - what the model had read
 * @param revised - what it would leave
 * @param current - the text now
 * @returns what the text now would become
 */
export function rebase(base: string, revised: string, current: string): string {
  if (base === current) return revised
  const [a, b, now] = [readWriting(base), readWriting(revised), readWriting(current)]
  /** For each block the model read: what takes its place, and what comes after it. -1 is the start. */
  const instead = new Map<number, WritingBlock | null>()
  const after = new Map<number, WritingBlock[]>()
  let last = -1
  for (const step of follow(a, b)) {
    if (step.a !== undefined) {
      last = step.a
      instead.set(last, step.b === undefined ? null : b[step.b])
    } else after.set(last, [...(after.get(last) ?? []), b[step.b!]])
  }
  const out: WritingBlock[] = [...(after.get(-1) ?? [])]
  for (const step of follow(a, now)) {
    const mine = step.b === undefined ? null : now[step.b]
    const untouched = step.a !== undefined && mine !== null && keyOf(a[step.a]) === keyOf(mine)
    if (untouched) {
      const theirs = instead.get(step.a!)
      if (theirs) out.push(theirs)
    } else if (mine) out.push(mine)
    if (step.a !== undefined) out.push(...(after.get(step.a) ?? []))
  }
  return writeWriting(out)
}
