import { useEffect, useRef, type ReactNode } from 'react'
import { Composer } from '../composer/Composer'
import { NewChatLight } from './NewChatLight'
import { SnapshotBeforeSwitch, type ChatSnapshot } from './SnapshotBeforeSwitch'
import { ChatNotices } from './ChatNotices'
import { ChatToolbar } from './ChatToolbar'
import { useFileDrop } from './useFileDrop'
import { stopReading } from '../../readAloud'
import { Destination } from './Destination'
import { HomeScreenHint } from './HomeScreenHint'
import { Empty } from './Empty'
import { messagesWithActions } from './messages'
import { Message } from './Message'
import { ActivityLine } from './ActivityLine'
import { computerLine } from './computerLine'
import { useChatChoices, useMessageBox, useOpenChat } from './conversation'
import { FindContext, useFindInChat } from './useFindInChat'
import { useStickyScroll } from './useStickyScroll'
import { useContextUse } from './useContextUse'
import { useShareChat } from './useShareChat'
import { useLanguage } from '../../language'

/**
 * The chat screen: toolbar, messages or the empty chat, notices, composer and where the data goes.
 * What it shows comes from the contexts of `conversation.ts`.
 *
 * @param props.initialSearch text to look for as soon as the chat opens
 * @param props.projectName name of the project the chat belongs to
 * @param props.expiryNotice notice about chats close to deletion
 * @returns the whole chat column
 */
export function ChatPane({
  initialSearch,
  projectName,
  expiryNotice
}: {
  initialSearch?: string
  projectName?: string
  expiryNotice?: ReactNode
}) {
  const { conversation, busy, activity, streamingMessageId } = useOpenChat()
  const { draft, onDraft, images, onImages, documents, onDocuments, onSend } = useMessageBox()
  const { external } = useChatChoices()
  const find = useFindInChat(initialSearch)
  const { scroller, onScroll } = useStickyScroll(find.query)
  const { shareChat, shareNote } = useShareChat()
  const { dragOver, fileError, enterFile, moveFile, leaveFile, dropFile } = useFileDrop({
    documents,
    images,
    onImages,
    onDocuments
  })
  const chatId = conversation?.id || ''
  const webSearch = conversation?.webSearch ?? false
  const empty = !conversation || conversation.messages.length === 0
  const area = useRef<HTMLDivElement>(null)
  const snapshot = useRef<ChatSnapshot>({ chat: '', boxes: [], takenAt: 0 })
  const { percent } = useContextUse()
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.chat

  // Leaving a chat stops the reading aloud.
  useEffect(() => () => stopReading(), [chatId, initialSearch])

  // A new answer silences the reading of the old one.
  useEffect(() => {
    if (busy) stopReading()
  }, [busy])

  return (
    <FindContext.Provider value={find}>
      <section
        lang={language}
        className="gesture-y relative flex min-w-0 flex-1 flex-col bg-[#0a0a0a]"
        onDragEnter={enterFile}
        onDragOver={moveFile}
        onDragLeave={leaveFile}
        onDrop={(event) => void dropFile(event)}
      >
        {dragOver && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/55">
            <p className="rounded-2xl border border-white/20 bg-[#141414] px-4 py-3 text-sm text-white">
              {labels.dropHere}
            </p>
          </div>
        )}
        <ChatToolbar onShare={shareChat} />
        <HomeScreenHint />
        {expiryNotice}
        <SnapshotBeforeSwitch chat={chatId} area={area} snapshot={snapshot} />
        <div ref={area} className="relative flex min-h-0 flex-1 flex-col">
          <div ref={scroller} className="phone-scroll flex-1 overflow-y-auto" onScroll={onScroll}>
            <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 pb-6 md:pb-8">
              {!conversation || empty ? (
                <Empty
                  key={chatId}
                  external={external}
                  projectName={projectName}
                  onPick={(text) => {
                    onDraft(text)
                    onSend(text)
                  }}
                />
              ) : (
                <div className="space-y-7 pt-5 md:space-y-9 md:pt-3">
                  {conversation.contestoCompatto && (
                    <p className="text-xs leading-5 text-white/50">{labels.summaryKept}</p>
                  )}
                  {messagesWithActions(conversation.messages, busy).map((item, index) => (
                    <div
                      key={item.message.id}
                      id={`msg-${item.message.id}`}
                      className={index === find.currentMatch ? 'rounded-2xl ring-1 ring-[#f4efe6]/40' : undefined}
                    >
                      <Message message={item.message} canEdit={item.canEdit} canRetry={item.canRetry} />
                    </div>
                  ))}
                  {/* During an answer the status line sits inside it: here it stays for the summary. */}
                  {busy && activity && !streamingMessageId && <ActivityLine text={computerLine(activity, labels)} />}
                </div>
              )}
            </div>
          </div>
          {empty && <NewChatLight chat={chatId} snapshot={snapshot} typed={draft.length} />}
        </div>
        <div className="phone-dock px-0 md:static md:bg-transparent md:px-4 md:pb-4">
          <div className="mx-auto w-full max-w-[760px]">
            <ChatNotices shareNote={shareNote} fileError={fileError} />
            <Composer />
            <Destination external={external} percent={percent} web={webSearch} />
          </div>
        </div>
      </section>
    </FindContext.Provider>
  )
}
