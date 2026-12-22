import { useContext } from 'react'
import { LeaveSheetContext } from '../common/leaveSheet'
import { useLanguage } from '../../language'
import { useReadyFrame } from '../../app/appFrame'
import { SideAnswer } from './SideAnswer'
import { SideQuestionBox } from './SideQuestionBox'

/**
 * What «Ask on the side» shows, in the panel beside the chat or in the sheet on a narrow screen: the title
 * with «Keep» and «Close», the answer being asked about, the questions and answers of the side chat, and
 * its own message box (`SideQuestionBox`). No props: it reads the side chat from the app.
 *
 * @returns the content, or nothing when the open chat has no side chat
 */
export function SideChatBody() {
  const { side } = useReadyFrame()
  const words = useLanguage().testi.chat.sidePanel
  // In the sheet from the bottom it slides away; the panel beside the chat closes at once.
  const leave = useContext(LeaveSheetContext)
  const { chat } = side
  if (!chat) return null

  return (
    <>
      <div className="flex items-center gap-2 px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{words.title}</h2>
        {side.canKeep && (
          <button type="button" onClick={side.keep} disabled={side.answering} className="btn btn-outline">
            {words.keep}
          </button>
        )}
        <button type="button" onClick={leave ?? side.close} className="btn btn-ghost">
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
            <SideAnswer key={message.id} message={message} />
          )
        )}
        {side.activity && !side.streamingMessageId && <p className="text-xs text-white/70">{side.activity}</p>}
      </div>
      <SideQuestionBox />
    </>
  )
}
