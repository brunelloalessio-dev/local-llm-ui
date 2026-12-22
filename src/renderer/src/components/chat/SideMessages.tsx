import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { SideAnswer } from './SideAnswer'
import { UserBubble } from './UserBubble'
import { useStickyScroll } from './useStickyScroll'

/**
 * The messages of the chat in the panel, kept at the bottom while an answer grows. A question asked on the
 * side starts with the answer it is about.
 *
 * @returns the messages, or nothing without a chat
 */
export function SideMessages() {
  const { side } = useReadyFrame()
  const words = useLanguage().testi.chat.sidePanel
  const { scroller, onScroll } = useStickyScroll('')
  const { chat, kind } = side
  if (!chat) return null
  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className="min-h-0 flex-1 space-y-3 overflow-y-auto border-y border-white/10 px-4 py-3"
    >
      {kind === 'aside' && (
        <figure className="rounded-xl border border-white/10 bg-surface px-3 py-2">
          <figcaption className="text-micro text-white/70">{words.quote}</figcaption>
          <blockquote className="selezionabile mt-1 line-clamp-4 whitespace-pre-wrap text-xs leading-5 text-white/70">
            {chat.continuedFrom?.summary}
          </blockquote>
        </figure>
      )}
      {chat.messages.map((message) =>
        message.role === 'assistant' ? (
          <SideAnswer key={message.id} message={message} />
        ) : kind === 'beside' ? (
          <UserBubble key={message.id} message={message} canEdit={false} />
        ) : (
          <div key={message.id} className="flex justify-end">
            <p className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-overlay px-4 py-2 text-sm leading-6">
              {message.content}
            </p>
          </div>
        )
      )}
      {side.activity && !side.streamingMessageId && <p className="text-xs text-white/70">{side.activity}</p>}
    </div>
  )
}
