import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { BesideNote } from './BesideNote'

/**
 * The message box of the panel: the question, Send or Stop, and what happens to it or where it goes.
 * While the open chat is being answered it says it waits. No props: it reads the side chat from the app.
 *
 * @returns the form
 */
export function SideQuestionBox() {
  const { side } = useReadyFrame()
  const { sidePanel: words, besidePanel } = useLanguage().testi.chat
  const beside = side.kind === 'beside'
  const idle = !side.answering && !side.waiting
  return (
    <form
      className="flex flex-col gap-2 px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault()
        side.send()
      }}
    >
      {side.waiting && <p className="text-xs text-white/70">{words.waiting}</p>}
      <div className="flex items-end gap-2">
        <textarea
          rows={2}
          value={side.draft}
          aria-label={beside ? besidePanel.field : words.field}
          placeholder={beside ? besidePanel.placeholder : words.placeholder}
          onChange={(event) => side.setDraft(event.target.value)}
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
          <button type="submit" disabled={!idle || !side.draft.trim()} className="btn btn-solid">
            {words.send}
          </button>
        )}
      </div>
      {beside ? <BesideNote /> : <p className="text-xs text-white/70">{words.note}</p>}
    </form>
  )
}
