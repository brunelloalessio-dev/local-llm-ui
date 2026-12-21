import type { ReactNode } from 'react'
import { useReadyFrame } from '../../app/appFrame'
import { MessageBoxContext, OpenChatContext, useOpenChat, type MessageBox } from './conversation'

/** The id of the message field of the panel. */
export const SIDE_FIELD = 'messaggio-lato'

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
  // The same for what is being written: a photo attached in the panel goes with the message of the panel.
  const box: MessageBox = {
    draft: side.box.text,
    onDraft: (text) => side.change({ text }),
    images: side.box.images,
    onImages: (images) => side.change({ images }),
    documents: side.box.documents,
    onDocuments: (documents) => side.change({ documents }),
    procedure: null,
    onProcedure: () => undefined,
    onSend: side.send,
    onStop: side.stop,
    fieldId: SIDE_FIELD
  }
  return (
    <OpenChatContext.Provider value={value}>
      <MessageBoxContext.Provider value={box}>{children}</MessageBoxContext.Provider>
    </OpenChatContext.Provider>
  )
}
