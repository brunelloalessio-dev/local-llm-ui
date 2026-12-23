// The editor of a text: what can be written in it, and what it starts from.
import { wrappingInputRule } from '@tiptap/core'
import { ListItem, OrderedList } from '@tiptap/extension-list'
import { useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import type { KeptThing } from '../../../../shared/kept'
import { useLanguage } from '../../language'
import { WritingChange } from './writingChange'
import { docOf } from './writingDoc'
import { blocksFrom } from './writingSaver'

/**
 * A numbered list always begins from one, as the kept text writes it. ! Only «1. » starts one: with the rule of the
 * editor «1995. » would become a list, and the year would be lost.
 */
const Numbers = OrderedList.extend({
  addAttributes: () => ({}),
  addInputRules() {
    return [wrappingInputRule({ find: /^1[.)]\s$/, type: this.type })]
  }
})

/**
 * Paragraphs, two sizes of title, two kinds of list, bold and italic: what the kept text can hold, and no more.
 *
 * @param thing the text as it was opened
 * @param onChange called with the editor at every change
 * @returns the editor
 */
export function useWritingEditor(thing: KeptThing, onChange: (editor: Editor) => void): Editor {
  const words = useLanguage().testi.writing
  return useEditor({
    // ! The page only runs and styles what is in its own files (the rule in index.html).
    injectCSS: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: false,
        listItem: false,
        orderedList: false,
        strike: false,
        trailingNode: false,
        underline: false
      }),
      // An entry of a list is one paragraph: no list inside a list, as in the text that is kept.
      ListItem.extend({ content: 'paragraph' }),
      Numbers,
      WritingChange.configure({ words })
    ],
    content: docOf(blocksFrom(thing.writing!)),
    editorProps: { attributes: { 'aria-label': words.paper, role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor }) => onChange(editor)
  })
}
