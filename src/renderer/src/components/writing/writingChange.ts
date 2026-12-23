// The changes still to decide, inside the editor: how their words look, the ✓ and ✗ after each, and what keeps the
// words of the person out of them.
import { Mark, type Editor } from '@tiptap/core'
import { closeHistory, isHistoryTransaction } from '@tiptap/pm/history'
import { Fragment, Slice, type Node } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { WritingBlock } from '../../../../shared/writing'
import { settle } from '../../../../shared/writingDiff'
import { blocksOf, CHANGE, docOf } from './writingDoc'

/** On a step that shows or decides changes: only those may put words of the model in the text. */
const DECIDED = 'writingDecided'

/** What the two buttons say. */
type ChangeOptions = { words: { accept: string; reject: string } }

/**
 * The ✓ and ✗ of a change.
 *
 * @param id the change
 * @param editor where it is
 * @param words what they say
 * @returns the element put after its words
 */
function buttons(id: number, editor: Editor, words: ChangeOptions['words']): HTMLElement {
  const box = document.createElement('span')
  box.className = 'ml-1 inline-flex select-none gap-0.5 align-middle'
  box.contentEditable = 'false'
  for (const accept of [true, false]) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = accept ? '✓' : '✗'
    button.title = accept ? words.accept : words.reject
    button.setAttribute('aria-label', button.title)
    button.className = `rounded-md px-1.5 text-xs hover:bg-white/10 ${accept ? 'text-emerald-400' : 'text-red-300'}`
    // The caret stays where the person was writing.
    button.addEventListener('mousedown', (event) => event.preventDefault())
    button.addEventListener('click', () => decideIn(editor, id, accept))
    box.append(button)
  }
  return box
}

/**
 * Where each change ends in the document.
 *
 * @param doc the document
 * @returns the last position of each change, by its number
 */
function endsOf(doc: Node): Map<number, number> {
  const ends = new Map<number, number>()
  doc.descendants((node, at) => {
    const mark = node.marks.find((one) => one.type.name === CHANGE)
    if (mark) ends.set(Number(mark.attrs.id), at + node.nodeSize)
  })
  return ends
}

/**
 * Takes the mark off what was just typed or pasted. ! Without it, words written inside a proposal would leave with it
 * when it is rejected.
 *
 * @param steps what just happened
 * @param state the editor after it
 * @returns the correction, or null when there is nothing to correct
 */
function ownWords(steps: readonly Transaction[], state: EditorState): Transaction | null {
  if (!steps.some((step) => step.docChanged)) return null
  if (steps.some((step) => step.getMeta(DECIDED) || isHistoryTransaction(step))) return null
  const type = state.schema.marks[CHANGE]
  const fix = state.tr
  steps.forEach((step, index) =>
    step.mapping.maps.forEach((map, at) =>
      map.forEach((_from, _to, from, to) => {
        const later = [step.mapping.slice(at + 1), ...steps.slice(index + 1).map((next) => next.mapping)]
        const [start, end] = later.reduce(([a, b], mapping) => [mapping.map(a, 1), mapping.map(b, -1)], [from, to])
        if (end > start && state.doc.rangeHasMark(start, end, type)) fix.removeMark(start, end, type)
      })
    )
  )
  return fix.docChanged ? fix : null
}

/**
 * What is copied, cut or dragged, as the text is until someone decides. ! The marks do not travel: without this, words
 * struck out and words proposed would both come back as the person's own.
 *
 * @param content a piece of the document
 * @returns it without what would come in, and with what would go out as plain words
 */
function undecided(content: Fragment): Fragment {
  const nodes: Node[] = []
  content.forEach((node) => {
    const mark = node.marks.find((one) => one.type.name === CHANGE)
    if (mark?.attrs.kind === 'ins') return
    const plain = mark ? node.mark(mark.removeFromSet(node.marks)) : node
    nodes.push(plain.isLeaf ? plain : plain.copy(undecided(plain.content)))
  })
  return Fragment.fromArray(nodes)
}

/** The mark of the changes, with its buttons. */
export const WritingChange = Mark.create<ChangeOptions>({
  name: CHANGE,
  inclusive: false,
  addOptions: () => ({ words: { accept: '', reject: '' } }),
  addAttributes: () => ({ id: { default: 0 }, kind: { default: 'ins' } }),
  // Nothing pasted from outside becomes a proposal.
  parseHTML: () => [],
  renderHTML: ({ mark }) =>
    mark.attrs.kind === 'del'
      ? ['del', { class: 'text-red-300 line-through' }, 0]
      : ['ins', { class: 'text-emerald-400 underline' }, 0],
  addProseMirrorPlugins() {
    const { editor, options } = this
    return [
      new Plugin({
        key: new PluginKey(CHANGE),
        appendTransaction: (steps, _before, state) => ownWords(steps, state),
        props: {
          transformCopied: (slice) => new Slice(undecided(slice.content), slice.openStart, slice.openEnd),
          decorations: (state) =>
            DecorationSet.create(
              state.doc,
              [...endsOf(state.doc)].map(([id, end]) =>
                Decoration.widget(end, () => buttons(id, editor, options.words), {
                  key: `change-${id}`,
                  side: 1,
                  marks: []
                })
              )
            )
        }
      })
    ]
  }
})

/**
 * Puts a text in the editor touching only what differs, so that the caret stays and Undo takes it back in one go.
 *
 * @param editor the editor
 * @param blocks the text to show
 */
export function showBlocks(editor: Editor, blocks: WritingBlock[]): void {
  const { state } = editor
  const doc = editor.schema.nodeFromJSON(docOf(blocks))
  const start = state.doc.content.findDiffStart(doc.content)
  const ends = state.doc.content.findDiffEnd(doc.content)
  if (start === null || !ends) return
  const overlap = Math.max(0, start - Math.min(ends.a, ends.b))
  let change = state.tr.replace(start, ends.a + overlap, doc.slice(start, ends.b + overlap))
  // A cut through a list may not fit back as it was: then the whole document is replaced.
  if (!change.doc.eq(doc)) change = state.tr.replaceWith(0, state.doc.content.size, doc.content)
  editor.view.dispatch(closeHistory(change).setMeta(DECIDED, true))
}

/**
 * Decides a change, or all of them. The caret goes back to the text: Undo and the next words are for it.
 *
 * @param editor the editor
 * @param id the change, null for all
 * @param accept whether it goes in
 */
export function decideIn(editor: Editor, id: number | null, accept: boolean): void {
  showBlocks(editor, settle(blocksOf(editor.getJSON()), id, accept))
  // On a phone the text is only read: nothing to focus.
  if (editor.isEditable) editor.view.focus()
}
