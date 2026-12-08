import { useEffect, useRef, type ReactNode } from 'react'
import { contextOf } from '../../../../shared/context'
import { documentBudget } from '../../../../shared/documentParts'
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
import { useChatAlerts, useChatChoices, useChatCommands, useMessageBox, useOpenChat } from './conversation'
import { FindContext, useFindInChat } from './useFindInChat'
import { useStickyScroll } from './useStickyScroll'
import { useQuote } from './useQuote'
import { useShareChat } from './useShareChat'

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
  const { conversation, status, busy, activity, streamingMessageId } = useOpenChat()
  const { draft, onDraft, image, onImage, documents, onDocuments, onSend, onStop } = useMessageBox()
  const { onMode, onModel, onWebSearch, think, onThink, numCtx, external } = useChatChoices()
  const { onEditLast, onRetryLast, onFollowUp, onMemory, onCompact } = useChatCommands()
  const { compactError, warning, hint, onFix } = useChatAlerts()
  const find = useFindInChat(initialSearch)
  const { scroller, onScroll } = useStickyScroll(find.query)
  const { quote, translateQuote, askAboutQuote } = useQuote()
  const { shareChat, shareNote } = useShareChat()
  const { dragOver, fileError, enterFile, moveFile, leaveFile, dropFile } = useFileDrop({ documents, onImage, onDocuments })
  const chatId = conversation?.id || ''
  const mode = conversation?.mode ?? 'chat'
  const model = conversation?.model ?? ''
  const webSearch = conversation?.webSearch ?? false
  const online = status?.online !== false
  const empty = !conversation || conversation.messages.length === 0
  const area = useRef<HTMLDivElement>(null)
  const snapshot = useRef<ChatSnapshot>({ chat: '', boxes: [], takenAt: 0 })
  const context = conversation?.messages.length
    ? contextOf(conversation, numCtx, status?.gestisceMemoria === false)
    : null
  const percent = context?.quota == null ? null : Math.round(context.quota * 100)

  // Leaving a chat stops the reading aloud.
  useEffect(() => () => stopReading(), [chatId, initialSearch])

  // A new answer silences the reading of the old one.
  useEffect(() => {
    if (busy) stopReading()
  }, [busy])

  return (
    <section
      className="gesture-y relative flex min-w-0 flex-1 flex-col bg-[#0a0a0a]"
      onDragEnter={enterFile}
      onDragOver={moveFile}
      onDragLeave={leaveFile}
      onDrop={(event) => void dropFile(event)}
    >
      {dragOver && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/55">
          <p className="rounded-2xl border border-white/20 bg-[#141414] px-4 py-3 text-sm text-white">Lascia la foto o il documento</p>
        </div>
      )}
      <FindContext.Provider value={find}>
        <ChatToolbar onShare={shareChat} />
      </FindContext.Provider>
      <HomeScreenHint />
      {expiryNotice}
      <SnapshotBeforeSwitch chat={chatId} area={area} snapshot={snapshot} />
      <div ref={area} className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="phone-scroll flex-1 overflow-y-auto"
        onScroll={onScroll}
      >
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
                <p className="text-xs leading-5 text-white/50">
                  Il modello tiene il riassunto. I messaggi restano in questa chat.
                </p>
              )}
              {messagesWithActions(conversation.messages, busy).map((item, index) => (
                <div key={item.message.id} id={`msg-${item.message.id}`} className={index === find.currentMatch ? 'rounded-2xl ring-1 ring-[#f4efe6]/40' : undefined}>
                <Message
                  message={item.message}
                  streaming={item.message.id === streamingMessageId}
                  activity={item.message.id === streamingMessageId ? activity : ''}
                  canEdit={item.canEdit}
                  canRetry={item.canRetry}
                  query={find.query}
                  onEdit={onEditLast}
                  onRetry={onRetryLast}
                  onFollowUp={onFollowUp}
                  onMemory={onMemory}
                />
                </div>
              ))}
              {/* During an answer the status line sits inside it: here it stays for the summary. */}
              {busy && activity && !streamingMessageId && <ActivityLine text={activity} />}
            </div>
          )}
        </div>
      </div>
      {empty && <NewChatLight chat={chatId} snapshot={snapshot} typed={draft.length} />}
      </div>
      <div className="phone-dock px-0 md:static md:bg-transparent md:px-4 md:pb-4">
        <div className="mx-auto w-full max-w-[760px]">
          <ChatNotices
            conversation={conversation}
            status={status}
            model={model}
            busy={busy}
            context={context}
            percent={percent}
            onFix={onFix}
            onCompact={onCompact}
            compactError={compactError}
            shareNote={shareNote}
            fileError={fileError}
            warning={warning}
            hint={hint}
            quote={quote}
            translateQuote={translateQuote}
            askAboutQuote={askAboutQuote}
          />
          <Composer
            value={draft}
            onChange={onDraft}
            image={image}
            onImage={onImage}
            documents={documents}
            onDocuments={onDocuments}
            onSubmit={() => onSend()}
            onStop={onStop}
            busy={busy}
            mode={mode}
            onMode={onMode}
            model={model}
            models={status?.models ?? (model ? [model] : [])}
            onModel={onModel}
            webSearch={webSearch}
            onWebSearch={onWebSearch}
            think={think}
            onThink={onThink}
            disabled={!online}
            space={documentBudget(numCtx, status?.gestisceMemoria === false)}
          />
          <Destination external={external} percent={percent} web={webSearch} />
        </div>
      </div>
    </section>
  )
}
