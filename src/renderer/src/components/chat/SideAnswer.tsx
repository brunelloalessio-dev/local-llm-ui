import type { UiMessage } from '../../../../shared/types'
import { useReadyFrame } from '../../app/appFrame'
import { OpenChatContext, useOpenChat } from './conversation'
import { SideAnswerBody } from './SideAnswerBody'

/**
 * One answer of «Ask on the side». The pieces of an answer read «the open chat» from the app; here that is
 * the side chat, so they follow its answer and not the one of the chat behind.
 *
 * @param props.message the answer in the side chat
 * @returns the answer, with what the side chat is doing
 */
export function SideAnswer({ message }: { message: UiMessage }) {
  const open = useOpenChat()
  const { side } = useReadyFrame()
  const value = {
    ...open,
    conversation: side.chat,
    busy: side.answering,
    activity: side.activity,
    streamingMessageId: side.streamingMessageId
  }
  return (
    <OpenChatContext.Provider value={value}>
      <SideAnswerBody message={message} />
    </OpenChatContext.Provider>
  )
}
