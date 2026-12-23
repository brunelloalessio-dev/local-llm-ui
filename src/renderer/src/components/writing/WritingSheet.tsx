import { EditorContent } from '@tiptap/react'
import type { KeptThing } from '../../../../shared/kept'
import { useLanguage } from '../../language'
import { useWriting } from './useWriting'
import { WritingFoot } from './WritingFoot'
import { WritingHead } from './WritingHead'
import { WritingTools } from './WritingTools'

/**
 * A text to write in: name and files on top, the look of the words, the paper, and what waits for a decision. It is
 * loaded apart, with the editor.
 *
 * @param props.thing the text as it is kept
 * @returns the sheet
 */
export function WritingSheet({ thing }: { thing: KeptThing }) {
  const words = useLanguage().testi.writing
  const writing = useWriting(thing)
  const { editor, blank, wide } = writing
  return (
    <>
      <WritingHead writing={writing} />
      {wide ? <WritingTools editor={editor} /> : <div className="border-b border-white/10" />}
      <div
        className="relative min-h-0 flex-1 cursor-text overflow-y-auto px-5 py-4"
        onClick={(event) => {
          // The empty space under the last line belongs to the text too.
          if (event.target === event.currentTarget) editor.commands.focus('end')
        }}
      >
        {blank && (
          <p aria-hidden="true" className="pointer-events-none absolute text-ui leading-7 text-white/70">
            {words.placeholder}
          </p>
        )}
        <EditorContent
          editor={editor}
          className="writing-paper markdown prose prose-invert prose-neutral max-w-none text-ui leading-7 prose-headings:font-semibold prose-headings:mb-2 prose-headings:mt-5 prose-p:my-3"
        />
      </div>
      <WritingFoot writing={writing} />
    </>
  )
}
