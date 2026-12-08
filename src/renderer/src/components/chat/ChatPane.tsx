import { useEffect, useRef, useState, type ReactNode } from 'react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { Conversation, Attachment, OllamaStatus } from '../../../../shared/types'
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
import { messagesWithActions, chatText } from './messages'
import { shareText } from './share'
import { Message } from './Message'
import { ActivityLine } from './ActivityLine'

/**
 * The chat screen: toolbar, messages or the empty chat, notices, composer and where the data goes.
 * It keeps scrolling, find in chat, the selected quote and dropped files.
 *
 * @param props.conversation the open chat, or null for a new one
 * @param props.status state of the model server, null while unknown
 * @param props.draft text being written; onDraft changes it
 * @param props.image attached photo as a data URL, or null; onImage changes it
 * @param props.documents attached documents; onDocuments changes them
 * @param props.initialSearch text to look for as soon as the chat opens
 * @param props.projectName name of the project the chat belongs to
 * @param props.busy true while the model is working
 * @param props.activity what it is doing, or empty
 * @param props.streamingMessageId id of the answer being written, or null
 * @param props.onSend sends the given text, or the draft
 * @param props.onFollowUp sends a suggested follow-up
 * @param props.onQuote sends a question about a selected passage
 * @param props.onMemory keeps or discards the proposed notes
 * @param props.onNew starts a new chat
 * @param props.onStop stops the answer
 * @param props.onMode changes the mode of the chat
 * @param props.onModel changes its model
 * @param props.onWebSearch turns web search on or off
 * @param props.think whether the model reasons before answering; onThink changes it
 * @param props.onOpenMenu opens the list of chats (phone)
 * @param props.onEditLast edits the last user message
 * @param props.onRetryLast redoes the last answer
 * @param props.onCompact shortens the context
 * @param props.compactError why that failed, or empty
 * @param props.warning warning about the answer in progress
 * @param props.hint what to do now, during a first try
 * @param props.onFix opens the setup checklist
 * @param props.numCtx context size set for the model
 * @param props.external outside service that receives the questions, or null
 * @param props.expiryNotice notice about chats close to deletion
 * @returns the whole chat column
 */
export function ChatPane({
  conversation,
  status,
  draft,
  onDraft,
  image,
  onImage,
  documents,
  onDocuments,
  initialSearch,
  projectName,
  busy,
  activity,
  streamingMessageId,
  onSend,
  onFollowUp,
  onQuote,
  onMemory,
  onNew,
  onStop,
  onMode,
  onModel,
  onWebSearch,
  think,
  onThink,
  onOpenMenu,
  onEditLast,
  onRetryLast,
  onCompact,
  compactError,
  warning,
  hint,
  onFix,
  numCtx,
  external,
  expiryNotice
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  draft: string
  onDraft: (value: string) => void
  image: string | null
  onImage: (image: string | null) => void
  documents: Attachment[]
  onDocuments: (documents: Attachment[]) => void
  initialSearch?: string
  projectName?: string
  busy: boolean
  activity: string
  streamingMessageId: string | null
  onSend: (text?: string) => void
  onFollowUp: (text: string) => void
  onQuote: (text: string) => void
  onMemory: (keep: boolean) => void
  onNew: () => void
  onStop: () => void
  onMode: (mode: Conversation['mode']) => void
  onModel: (model: string) => void
  onWebSearch: (value: boolean) => void
  think: boolean
  onThink: (value: boolean) => void
  onOpenMenu: () => void
  onEditLast: () => void
  onRetryLast: () => void
  onCompact: () => void
  compactError: string
  warning?: string
  /** What to do now, during one of the first tries. */
  hint?: string
  /** Only on the computer: opens the setup checklist. */
  onFix?: () => void
  numCtx: number
  /** Where the questions go if they leave the computer: depends on the server and the chat's model. */
  external: string | null
  /** The notice about the chats that are about to be deleted. */
  expiryNotice?: ReactNode
}) {
  const scroller = useRef<HTMLDivElement>(null)
  // Whether the view follows the bottom as the answer grows.
  const stick = useRef(true)
  const [findOpen, setFindOpen] = useState(false)
  const [findText, setFindText] = useState('')
  const [cursor, setCursor] = useState(0)
  const [quote, setQuote] = useState('')
  const [shareNote, setShareNote] = useState('')
  const { dragOver, fileError, enterFile, moveFile, leaveFile, dropFile } = useFileDrop({ documents, onImage, onDocuments })
  const chatId = conversation?.id || ''
  const query = findText.trim().toLocaleLowerCase('it')
  // Messages that match: their text, the names of their documents and their older versions.
  const matches = !query
    ? []
    : (conversation?.messages ?? []).flatMap((message, index) => {
        const names = attachmentsOf(message).map((doc) => doc.nome).join('\n')
        const older = (message.versioni || []).map((version) => version.content).join('\n')
        const text = `${message.content}\n${names}\n${older}`.toLocaleLowerCase('it')
        return text.includes(query) ? [index] : []
      })
  const currentMatch = matches.length ? matches[Math.min(cursor, matches.length - 1)] : -1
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

  // Another chat starts clean; leaving it also stops the reading aloud.
  useEffect(() => {
    setFindText(initialSearch || '')
    setFindOpen(Boolean(initialSearch))
    setCursor(0)
    setQuote('')
    setShareNote('')
    return () => stopReading()
  }, [chatId, initialSearch])

  useEffect(() => {
    if (!shareNote) return
    const timer = window.setTimeout(() => setShareNote(''), 1500)
    return () => window.clearTimeout(timer)
  }, [shareNote])

  // A new answer silences the reading of the old one.
  useEffect(() => {
    if (busy) stopReading()
  }, [busy])

  // ⌘F on the Mac, Ctrl+F elsewhere: find in this chat. On the Mac Ctrl+F stays with the cursor.
  useEffect(() => {
    if (empty) return
    const mac = /Mac|iPhone|iPad/.test(navigator.platform)
    /**
     * Opens the find field on the shortcut, unless a sheet is open.
     *
     * @param event the key pressed
     */
    const onKey = (event: KeyboardEvent) => {
      const command = mac ? event.metaKey : event.ctrlKey
      if (!command || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'f') return
      if (document.querySelector('.sheet-panel')) return
      event.preventDefault()
      setFindOpen(true)
      requestAnimationFrame(() => {
        // There are two bars, for computer and phone: take the visible one.
        const field = [...document.querySelectorAll<HTMLInputElement>('[data-trova]')].find((el) => el.offsetParent)
        field?.focus()
        field?.select()
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [empty])

  useEffect(() => {
    setCursor(0)
  }, [query])

  // A single chase of the bottom, which carries on from one update to the next.
  const chaseFrame = useRef(0)
  const previousScroll = useRef(0)

  /** Glides towards the bottom, a fifth of what is left at each frame. Does nothing if already gliding. */
  function chase() {
    if (chaseFrame.current) return
    /** One step of the glide; it ends at the bottom or when the reader scrolls away. */
    const step = () => {
      const el = scroller.current
      const remaining = el ? el.scrollHeight - el.clientHeight - el.scrollTop : 0
      if (!el || !stick.current || remaining < 1) {
        chaseFrame.current = 0
        return
      }
      el.scrollTop += Math.max(1, remaining * 0.2)
      chaseFrame.current = requestAnimationFrame(step)
    }
    chaseFrame.current = requestAnimationFrame(step)
  }

  useEffect(() => () => cancelAnimationFrame(chaseFrame.current), [])

  useEffect(() => {
    const el = scroller.current
    if (!el || !stick.current || query) return
    // While the answer arrives the view glides to the bottom, without jumps. Opening a chat goes at once.
    if (streamingMessageId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) chase()
    else el.scrollTop = el.scrollHeight
  }, [conversation?.messages, activity, streamingMessageId, query])

  useEffect(() => {
    if (currentMatch < 0) return
    const id = conversation?.messages[currentMatch]?.id
    if (!id) return
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [currentMatch, conversation?.messages, query])

  // A selection inside the text of an answer becomes a quote to ask about.
  useEffect(() => {
    /** Reads the current selection: too short, too long or outside an answer clears the quote. */
    const update = () => {
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setQuote('')
        return
      }
      const text = sel.toString().replace(/\s+/g, ' ').trim()
      if (text.length < 2 || text.length > 700) {
        setQuote('')
        return
      }
      const node = sel.getRangeAt(0).commonAncestorContainer
      const el = node instanceof Element ? node : node.parentElement
      if (!el?.closest('[data-risposta] .markdown')) {
        setQuote('')
        return
      }
      setQuote(text)
    }
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  /** Sends a request to explain the selected passage. */
  function askAboutQuote() {
    if (!quote || busy) return
    const text = `Spiegami questo passaggio, restando su quello che dice:\n\n> ${quote}`
    window.getSelection()?.removeAllRanges()
    setQuote('')
    onQuote(text)
  }

  /** Sends a request to translate the selected passage, to or from Italian. */
  function translateQuote() {
    if (!quote || busy) return
    const text = `Traduci questo passaggio. Se è in italiano, traducilo in inglese. Se è in un'altra lingua, traducilo in italiano. Resta fedele al testo:\n\n> ${quote}`
    window.getSelection()?.removeAllRanges()
    setQuote('')
    onQuote(text)
  }

  /** Shares the whole chat as text, or copies it where sharing is not available. */
  function shareChat() {
    if (!conversation || conversation.messages.length === 0 || busy) return
    void shareText(chatText(conversation)).then((result) => {
      if (result === 'copiato') setShareNote('Copiato')
    })
  }

  /**
   * Moves among the matches, wrapping around at both ends.
   *
   * @param direction -1 for the previous one, 1 for the next
   */
  function goToMatch(direction: number) {
    if (!matches.length) return
    setCursor((index) => (index + direction + matches.length) % matches.length)
  }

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
      <ChatToolbar
        conversation={conversation}
        busy={busy}
        findText={findText}
        setFindText={setFindText}
        findOpen={findOpen}
        setFindOpen={setFindOpen}
        matches={matches}
        cursor={cursor}
        goToMatch={goToMatch}
        shareChat={shareChat}
        onNew={onNew}
        onOpenMenu={onOpenMenu}
      />
      <HomeScreenHint />
      {expiryNotice}
      <SnapshotBeforeSwitch chat={chatId} area={area} snapshot={snapshot} />
      <div ref={area} className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="phone-scroll flex-1 overflow-y-auto"
        onScroll={(event) => {
          const el = event.currentTarget
          const remaining = el.scrollHeight - el.scrollTop - el.clientHeight
          // ! Only scrolling back up detaches from the bottom: a tall block that has just appeared does not count.
          if (remaining < 2) stick.current = true
          else if (el.scrollTop < previousScroll.current - 1) stick.current = false
          else if (remaining < 80) stick.current = true
          previousScroll.current = el.scrollTop
        }}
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
                <div key={item.message.id} id={`msg-${item.message.id}`} className={index === currentMatch ? 'rounded-2xl ring-1 ring-[#f4efe6]/40' : undefined}>
                <Message
                  message={item.message}
                  streaming={item.message.id === streamingMessageId}
                  activity={item.message.id === streamingMessageId ? activity : ''}
                  canEdit={item.canEdit}
                  canRetry={item.canRetry}
                  query={query}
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
