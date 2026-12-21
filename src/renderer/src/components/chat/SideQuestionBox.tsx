import { useState } from 'react'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { AttachedDocuments } from '../composer/AttachedDocuments'
import { AttachedPhoto } from '../composer/AttachedPhoto'
import { useReading } from '../composer/attachmentReading'
import { AttachMenu } from '../composer/AttachMenu'
import { BesideNote } from './BesideNote'
import { useMessageBox } from './conversation'
import { SIDE_FIELD } from './SideOpenChat'

/**
 * The message box of the panel: the question, Send or Stop, and what happens to it or where it goes. A chat opened
 * to the side takes photos and documents too. While the open chat is being answered it says it waits. No props: it
 * reads the side chat from the app.
 *
 * @returns the form
 */
export function SideQuestionBox() {
  const { side } = useReadyFrame()
  const { sidePanel: words, besidePanel } = useLanguage().testi.chat
  const { draft, onDraft, images, documents } = useMessageBox()
  const [problem, setProblem] = useState('')
  const reading = useReading()
  const beside = side.kind === 'beside'
  const idle = !side.answering && !side.waiting && !reading
  const something = Boolean(draft.trim() || images.length || documents.length)
  return (
    <form
      className="flex flex-col gap-2 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault()
        side.send()
      }}
    >
      {side.waiting && <p className="text-xs text-white/70">{words.waiting}</p>}
      {beside && (
        <div className="-mx-3 empty:hidden">
          <AttachedPhoto />
          <AttachedDocuments canCompare={false} />
        </div>
      )}
      {problem && <p className="text-xs text-red-300">{problem}</p>}
      <div className="flex items-end gap-2">
        {beside && <AttachMenu onProblem={setProblem} />}
        <textarea
          id={SIDE_FIELD}
          rows={2}
          value={draft}
          aria-label={beside ? besidePanel.field : words.field}
          placeholder={beside ? besidePanel.placeholder : words.placeholder}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              side.send()
            }
          }}
          className="field min-w-0 flex-1 resize-none"
        />
        {side.answering ? (
          <button type="button" onClick={side.stop} className="btn btn-outline">
            {words.stop}
          </button>
        ) : (
          <button type="submit" disabled={!idle || !something} className="btn btn-solid">
            {words.send}
          </button>
        )}
      </div>
      {beside ? <BesideNote /> : <p className="text-xs text-white/70">{words.note}</p>}
    </form>
  )
}
