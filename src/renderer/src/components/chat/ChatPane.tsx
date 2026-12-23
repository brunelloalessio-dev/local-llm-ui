import { useEffect, useRef, type ReactNode } from 'react'
import { ContinuedNote } from './ContinuedNote'
import { NewChatLight } from './NewChatLight'
import { SnapshotBeforeSwitch, type ChatSnapshot } from './SnapshotBeforeSwitch'
import { ChatToolbar } from './ChatToolbar'
import { useFileDrop } from './useFileDrop'
import { stopReading } from '../../readAloud'
import { HomeScreenHint } from './HomeScreenHint'
import { NoteTidyNotice } from './NoteTidyNotice'
import { RestoredNotice } from './RestoredNotice'
import { useChatChoices, useMessageBox, useOpenChat } from './conversation'
import { FindFieldContext } from '../common/findField'
import { useWindowCommand } from '../common/useWindowCommand'
import { FindContext, useFindInChat } from './useFindInChat'
import { useStickyScroll } from './useStickyScroll'
import { useShareChat } from './useShareChat'
import { useLanguage } from '../../language'
import { ChatDock } from './ChatDock'
import { ChatTranscript } from './ChatTranscript'
import { RevisionLayout } from './RevisionLayout'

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
  const { conversation, busy } = useOpenChat()
  const { onWebSearch } = useChatChoices()
  const { draft, onDraft, images, documents, onImages, onDocuments } = useMessageBox()
  const find = useFindInChat(initialSearch)
  const { scroller, onScroll } = useStickyScroll(find.query)
  const { shareChat, shareNote } = useShareChat()
  const { dragOver, fileError, enterFile, moveFile, leaveFile, dropFile } = useFileDrop({
    documents,
    images,
    onImages,
    onDocuments,
    draft,
    onDraft
  })
  const chatId = conversation?.id || ''
  const empty = !conversation || conversation.messages.length === 0
  const area = useRef<HTMLDivElement>(null)
  const snapshot = useRef<ChatSnapshot>({ chat: '', boxes: [], takenAt: 0 })
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.chat

  // * The same limits as the Web button: nothing changes while the model works, and a coding chat has no Web.
  useWindowCommand('web', busy || conversation?.repoId ? null : () => onWebSearch(!conversation?.webSearch))

  // Leaving a chat stops the reading aloud.
  useEffect(() => () => stopReading(), [chatId, initialSearch])

  // A new answer silences the reading of the old one.
  useEffect(() => {
    if (busy) stopReading()
  }, [busy])

  return (
    <FindContext.Provider value={find}>
      <FindFieldContext.Provider value={find}>
        <RevisionLayout>
          <section
            lang={language}
            className="gesture-y relative flex min-w-0 flex-1 flex-col bg-surface"
            onDragEnter={enterFile}
            onDragOver={moveFile}
            onDragLeave={leaveFile}
            onDrop={(event) => void dropFile(event)}
          >
            {dragOver && (
              <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/55">
                <p className="rounded-2xl border border-white/20 bg-raised px-4 py-3 text-sm text-white">
                  {labels.dropHere}
                </p>
              </div>
            )}
            <ChatToolbar onShare={shareChat} />
            <HomeScreenHint />
            {expiryNotice}
            <RestoredNotice />
            <NoteTidyNotice />
            <ContinuedNote />
            <SnapshotBeforeSwitch chat={chatId} area={area} snapshot={snapshot} />
            <div ref={area} className="relative flex min-h-0 flex-1 flex-col">
              <div ref={scroller} className="phone-scroll flex-1 overflow-y-auto" onScroll={onScroll}>
                <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 pb-6 md:pb-8">
                  <ChatTranscript projectName={projectName} />
                </div>
              </div>
              {empty && !conversation?.temporary && (
                <NewChatLight chat={chatId} snapshot={snapshot} typed={draft.length} />
              )}
            </div>
            <ChatDock shareNote={shareNote} fileError={fileError} />
          </section>
        </RevisionLayout>
      </FindFieldContext.Provider>
    </FindContext.Provider>
  )
}
