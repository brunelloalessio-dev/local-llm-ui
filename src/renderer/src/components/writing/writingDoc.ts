// Between the blocks of `shared/writing.ts` and the document of the editor. No DOM here: the tests use it as it is.
import type { JSONContent } from '@tiptap/core'
import { tidyRuns, type WritingBlock, type WritingKind, type WritingRun } from '../../../../shared/writing'

/** The mark on the words the model would add or take away. */
export const CHANGE = 'change'

/** The words of a block as nodes of the editor. */
function inline(runs: WritingRun[]): JSONContent[] {
  return tidyRuns(runs).flatMap((run) => {
    const marks = [
      ...(run.bold ? [{ type: 'bold' }] : []),
      ...(run.italic ? [{ type: 'italic' }] : []),
      ...(run.change ? [{ type: CHANGE, attrs: run.change }] : [])
    ]
    return run.text
      .split('\n')
      .flatMap((text, index): JSONContent[] => [
        ...(index ? [{ type: 'hardBreak', marks }] : []),
        ...(text ? [{ type: 'text', text, marks }] : [])
      ])
  })
}

/** A block that is not in a list. */
const single = ({ kind, runs }: WritingBlock): JSONContent =>
  kind === 'h1' || kind === 'h2'
    ? { type: 'heading', attrs: { level: kind === 'h1' ? 1 : 2 }, content: inline(runs) }
    : { type: 'paragraph', content: inline(runs) }

/**
 * The document of the editor for a text.
 *
 * @param blocks the text
 * @returns the document; it always has a paragraph to write in
 */
export function docOf(blocks: WritingBlock[]): JSONContent {
  const content: JSONContent[] = []
  let list: WritingKind | null = null
  for (const block of blocks) {
    const listed = block.kind === 'bullet' || block.kind === 'number'
    if (!listed) content.push(single(block))
    else {
      const item = { type: 'listItem', content: [{ type: 'paragraph', content: inline(block.runs) }] }
      if (list === block.kind) content[content.length - 1].content!.push(item)
      else content.push({ type: block.kind === 'bullet' ? 'bulletList' : 'orderedList', content: [item] })
    }
    list = listed ? block.kind : null
  }
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

/** The words of a node of the editor, with their look. */
function runsOf(node: JSONContent): WritingRun[] {
  return tidyRuns(
    (node.content ?? []).map(({ type, text = '', marks = [] }): WritingRun => {
      const change = marks.find((mark) => mark.type === CHANGE)?.attrs
      return {
        text: type === 'hardBreak' ? '\n' : text,
        ...(marks.some((mark) => mark.type === 'bold') && { bold: true as const }),
        ...(marks.some((mark) => mark.type === 'italic') && { italic: true as const }),
        ...(change && { change: { id: Number(change.id), kind: change.kind === 'del' ? 'del' : 'ins' } })
      }
    })
  )
}

/**
 * The text of a document of the editor.
 *
 * @param doc the document
 * @returns its blocks; nothing for a sheet with only an empty paragraph
 */
export function blocksOf(doc: JSONContent): WritingBlock[] {
  const blocks = (doc.content ?? []).flatMap((node): WritingBlock[] => {
    if (node.type === 'heading') return [{ kind: node.attrs?.level === 1 ? 'h1' : 'h2', runs: runsOf(node) }]
    if (node.type !== 'bulletList' && node.type !== 'orderedList') return [{ kind: 'p', runs: runsOf(node) }]
    const kind = node.type === 'bulletList' ? 'bullet' : 'number'
    return (node.content ?? []).flatMap((item) => (item.content ?? []).map((line) => ({ kind, runs: runsOf(line) })))
  })
  return blocks.length === 1 && blocks[0].kind === 'p' && !blocks[0].runs.length ? [] : blocks
}
