import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { AnswerText } from './AnswerText'

/**
 * The panel beside the open chat for «Ask on the side»: the answer being asked about, the questions and
 * answers of the side chat, and its own message box. Closing it throws the side chat away. On a screen
 * too narrow for it the app shows the side chat in full view instead, so this renders nothing there.
 * No props: it reads the side chat from the app.
 *
 * @returns the panel, or nothing when the open chat has no side chat
 */
export function SidePanel() {
  const { side } = useReadyFrame()
  const words = useLanguage().testi.chat.sidePanel
  const { chat } = side
  if (!chat) return null
  const idle = !side.answering && !side.waiting

  return (
    <aside
      aria-label={words.title}
      className="hidden min-h-0 w-[26rem] shrink-0 flex-col border-l border-white/10 bg-raised min-[900px]:flex"
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{words.title}</h2>
        <button type="button" onClick={side.close} className="btn btn-ghost">
          {words.close}
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto border-y border-white/10 px-4 py-3">
        <figure className="rounded-xl border border-white/10 bg-surface px-3 py-2">
          <figcaption className="text-micro text-white/70">{words.quote}</figcaption>
          <blockquote className="selezionabile mt-1 line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-white/70">
            {chat.continuedFrom?.summary}
          </blockquote>
        </figure>
        {chat.messages.map((message) =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end">
              <p className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-overlay px-4 py-2 text-sm leading-6">
                {message.content}
              </p>
            </div>
          ) : (
            <div key={message.id} className="text-sm leading-6">
              <AnswerText
                messageId={message.id}
                text={message.content}
                streaming={message.id === side.streamingMessageId}
              />
              {message.error && <p className="text-xs text-red-300">{message.error}</p>}
            </div>
          )
        )}
        {side.activity && !side.streamingMessageId && <p className="text-xs text-white/70">{side.activity}</p>}
      </div>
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
            aria-label={words.field}
            placeholder={words.placeholder}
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
        <p className="text-xs text-white/70">{words.note}</p>
      </form>
    </aside>
  )
}
