import { ActivityLine } from './ActivityLine'
import { computerLine } from './computerLine'
import { useChatChoices, useMessageBox, useOpenChat } from './conversation'
import { Empty } from './Empty'
import { CodingEmpty } from '../coding/CodingEmpty'
import { Message } from './Message'
import { messagesWithActions } from './messages'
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
      {messagesWithActions(conversation.messages, busy).map((item, index) => (
        <div
          key={item.message.id}
          id={`msg-${item.message.id}`}
          className={index === find.currentMatch ? 'rounded-2xl ring-1 ring-cream/40' : undefined}
        >
          <Message message={item.message} canEdit={item.canEdit} canRetry={item.canRetry} />
        </div>
      ))}
      {/* During an answer the status line sits inside it: here it stays for the summary. */}
      {busy && activity && !streamingMessageId && <ActivityLine text={computerLine(activity, labels)} />}
    </div>
  )
}
