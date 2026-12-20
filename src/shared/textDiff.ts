/**
 * What changed between two versions of a text (two Word files, two PDFs, two pasted contracts): the
 * sentences that entered, left or changed, computed here and not by the model, which only shows the table.
 * Built on `compareDocuments`, the same comparison as the «Confronta» window. Logic only, with no
 * Electron and no DOM.
 */
import { compareDocuments } from './compareText'
import { TEXT_DIFF_CELL_MAX, TEXT_DIFF_MAX } from './limits'
import { cutText } from './validate'

/** One change: a sentence that is new, gone, or rewritten. */
export type TextChange = { kind: 'entrata' | 'uscita' | 'cambiata'; before: string; after: string }

/** The changes shown, how many more there were, and how many separate places changed. */
export type TextDiff = { changes: TextChange[]; more: number; places: number }

/** A row of `lineDiff`: mark, number, text. */
const ROW = /^([-+ ])(\d+)\t(.*)$/s

/**
 * Compares two texts sentence by sentence.
 *
 * @param before - the older text
 * @param after - the newer text
 * @returns the changes in reading order (up to `TEXT_DIFF_MAX`), the rest counted
 * @example diffTexts('Costa 10 euro.', 'Costa 12 euro.').changes[0].kind // 'cambiata'
 */
export function diffTexts(before: string, after: string): TextDiff {
  const { diff, changes: places } = compareDocuments(before, after)
  const rows = diff.split('\n')
  const all: TextChange[] = []
  let at = 0
  while (at < rows.length) {
    const removed: string[] = []
    const added: string[] = []
    while (rows[at]?.startsWith('-') && ROW.test(rows[at])) removed.push(ROW.exec(rows[at++])![3])
    while (rows[at]?.startsWith('+') && ROW.test(rows[at])) added.push(ROW.exec(rows[at++])![3])
    if (!removed.length && !added.length) {
      at += 1
      continue
    }
    // A run of removed sentences followed by added ones: they replace one another, in order.
    const pairs = Math.min(removed.length, added.length)
    for (let i = 0; i < pairs; i++) all.push({ kind: 'cambiata', before: removed[i], after: added[i] })
    for (const text of removed.slice(pairs)) all.push({ kind: 'uscita', before: text, after: '' })
    for (const text of added.slice(pairs)) all.push({ kind: 'entrata', before: '', after: text })
  }
  return { changes: all.slice(0, TEXT_DIFF_MAX), more: Math.max(0, all.length - TEXT_DIFF_MAX), places }
}

/** A cell of the table: one line, the bar that would split the column escaped, cut when long. */
const cell = (text: string): string =>
  cutText(text.replace(/\s+/g, ' '), TEXT_DIFF_CELL_MAX).replace(/\|/g, '\\|') || '—'

/**
 * The changes as a Markdown table, for the model to show as it is.
 *
 * @param diff - the result of `diffTexts`
 * @returns the table, or a sentence when nothing changed
 */
export function textDiffTable(diff: TextDiff): string {
  if (!diff.changes.length) return 'Nessuna differenza tra i due testi.'
  const rows = diff.changes.map((c) => `| ${c.kind} | ${cell(c.before)} | ${cell(c.after)} |`)
  const more = diff.more ? `\n…e altre ${diff.more} differenze non scritte.` : ''
  return `| Cosa | Prima | Dopo |\n| --- | --- | --- |\n${rows.join('\n')}${more}`
}
