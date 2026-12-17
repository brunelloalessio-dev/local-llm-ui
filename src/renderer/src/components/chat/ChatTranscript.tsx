import { ActivityLine } from './ActivityLine'
import { computerLine } from './computerLine'
import { useChatChoices, useMessageBox, useOpenChat } from './conversation'
import { Empty } from './Empty'
import { CodingEmpty } from '../coding/CodingEmpty'
import { DayHeading } from './DayHeading'
import { Message } from './Message'
import { messagesWithActions } from './messages'
import { sameDay } from '../../../../shared/messageDay'
import { useLanguage } from '../../language'
import { useFind } from './useFindInChat'

/**
 * The messages of the open chat, or the empty screen when it has none yet.
 * It uses the search `ChatPane` provides.
 *
 * @param props.projectName name of the project, shown on the empty screen
 * @returns the messages, or the welcome
 */
export function ChatTranscript({ projectName }: { projectName?: string }) {
  const { conversation, busy, activity, streamingMessageId } = useOpenChat()
  const { onDraft, onSend } = useMessageBox()
  const { external } = useChatChoices()
  const find = useFind()
  const labels = useLanguage().testi.chat
  const chatId = conversation?.id || ''
  const empty = !conversation || conversation.messages.length === 0

  if (conversation?.repoId && empty) {
    return (
      <CodingEmpty
        key={chatId}
        external={external}
        onPick={(text) => {
          onDraft(text)
          onSend(text)
        }}
      />
    )
  }

  if (!conversation || empty) {
    return (
      <Empty
        key={chatId}
        external={external}
        projectName={projectName}
        onPick={(text) => {
          onDraft(text)
          onSend(text)
        }}
      />
    )
  }

  return (
    <div className="space-y-7 pt-5 md:space-y-9 md:pt-3">
      {conversation.contestoCompatto && <p className="text-xs leading-5 text-white/70">{labels.summaryKept}</p>}
      {messagesWithActions(conversation.messages, busy).map((item, index, all) => {
        const at = item.message.at
        const before = all[index - 1]?.message.at
        // A heading where the day changes; on the first message only if it is not from today.
        const newDay = Boolean(at) && (before ? !sameDay(before, at as number) : !sameDay(Date.now(), at as number))
        return (
          <div key={item.message.id} className="space-y-7 md:space-y-9">
            {newDay && <DayHeading at={at as number} />}
            <div
              id={`msg-${item.message.id}`}
              className={index === find.currentMatch ? 'rounded-2xl ring-1 ring-cream/40' : undefined}
            >
              <Message message={item.message} canEdit={item.canEdit} canRetry={item.canRetry} />
            </div>
          </div>
        )
      })}
      {/* During an answer the status line sits inside it: here it stays for the summary. */}
      {busy && activity && !streamingMessageId && <ActivityLine text={computerLine(activity, labels)} />}
    </div>
  )
}
