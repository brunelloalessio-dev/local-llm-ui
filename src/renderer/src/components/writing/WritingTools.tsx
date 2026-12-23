import type { Editor } from '@tiptap/react'
import { useEditorState } from '@tiptap/react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'

/** Out of a list first: an entry holds no title. */
function nextHeading(editor: Editor) {
  const chain = editor.chain().focus()
  if (editor.isActive('bulletList')) chain.toggleBulletList()
  if (editor.isActive('orderedList')) chain.toggleOrderedList()
  if (editor.isActive('heading', { level: 1 })) chain.setHeading({ level: 2 }).run()
  else if (editor.isActive('heading')) chain.setParagraph().run()
  else chain.setHeading({ level: 1 }).run()
}

/**
 * The look of the words: bold, italic, title and the two lists, lit where the caret is.
 *
 * @param props.editor the editor
 * @returns the row of buttons
 */
export function WritingTools({ editor }: { editor: Editor }) {
  const words = useLanguage().testi.writing
  const active = useEditorState({
    editor,
    selector: ({ editor: now }) => ({
      bold: now.isActive('bold'),
      italic: now.isActive('italic'),
      heading: now.isActive('heading'),
      bullets: now.isActive('bulletList'),
      numbers: now.isActive('orderedList')
    })
  })
  const list = (kind: 'bullets' | 'numbers') => {
    const chain = editor.chain().focus()
    if (active.heading) chain.setParagraph()
    if (kind === 'bullets') chain.toggleBulletList().run()
    else chain.toggleOrderedList().run()
  }
  const tools = [
    {
      key: 'bold',
      label: 'B',
      hint: words.bold,
      look: 'font-bold',
      run: () => editor.chain().focus().toggleBold().run()
    },
    {
      key: 'italic',
      label: 'I',
      hint: words.italic,
      look: 'italic',
      run: () => editor.chain().focus().toggleItalic().run()
    },
    { key: 'heading', label: words.heading, hint: words.headingHint, look: '', run: () => nextHeading(editor) },
    { key: 'bullets', label: words.bullets, hint: words.bulletsHint, look: '', run: () => list('bullets') },
    { key: 'numbers', label: words.numbers, hint: words.numbersHint, look: '', run: () => list('numbers') }
  ] as const
  return (
    <div role="toolbar" aria-label={words.tools} className="flex flex-wrap gap-1 border-b border-white/10 px-3 pb-2">
      {tools.map(({ key, label, hint, look, run }) => (
        <Hint key={key} text={hint}>
          <button
            type="button"
            aria-label={hint}
            aria-pressed={active[key]}
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className={`btn btn-ghost ${look} ${active[key] ? 'bg-white/10' : ''}`}
          >
            {label}
          </button>
        </Hint>
      ))}
    </div>
  )
}
