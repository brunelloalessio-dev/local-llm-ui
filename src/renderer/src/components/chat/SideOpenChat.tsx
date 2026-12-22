import type { ReactNode } from 'react'
import { useReadyFrame } from '../../app/appFrame'
import { OpenChatContext, useOpenChat } from './conversation'

/**
 * The pieces of a chat read «the open chat» from the app; inside the panel that is the chat of the panel, so
 * they follow its answer and not the one of the chat in the middle.
 *
 * @param props.children what the panel shows
 * @returns the same, reading the chat of the panel
 */
export function SideOpenChat({ children }: { children: ReactNode }) {
  const open = useOpenChat()
  const { side } = useReadyFrame()
  const value = {
    ...open,
    conversation: side.chat,
    busy: side.answering,
    activity: side.activity,
    streamingMessageId: side.streamingMessageId
  }
  return <OpenChatContext.Provider value={value}>{children}</OpenChatContext.Provider>
}
