import { branchBlocked } from '../../../../shared/summary'
import { AutomationCard } from './AutomationCard'
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { attachmentsOf, photosOf } from '../../../../shared/attachments'
import type { UiMessage } from '../../../../shared/types'
import { MarkdownView } from './MarkdownView'
import { isReading, readAloud, onReadingChange } from '../../readAloud'
import { versionIndex, messageView } from './messages'
import { shareText, copyText } from './share'
import { Sources } from './Sources'
import { WorkLog } from './WorkLog'
import { RetryMenu } from './RetryMenu'
import { useChatCommands, useOpenChat } from './conversation'
import { useFind } from './useFindInChat'
import { useLanguage } from '../../language'

/**
 * One message of the chat: the bubble of the user, or the answer with its work, sources,
 * versions, follow-up questions, notes to keep and buttons.
 *
 * @param props.message the message
 * @param props.canEdit whether the user message can be edited
 * @param props.canRetry whether the answer can be redone; it also unlocks versions, follow-ups,
 *   notes and reading aloud
 * @returns the user bubble or the answer
 */
export function Message({ message, canEdit, canRetry }: { message: UiMessage; canEdit: boolean; canRetry: boolean }) {
  const { streamingMessageId, conversation } = useOpenChat()
  const [branchNote, setBranchNote] = useState(false)
  const { onEditLast: onEdit, onRetryLast: onRetry, onBranch, onFollowUp, onMemory } = useChatCommands()
  const { query } = useFind()
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.chat
  const streaming = message.id === streamingMessageId
  // Older versions of a redone answer; the index equal to their number is the current one.
  const previous = message.versioni?.length || 0
  const [view, setView] = useState(previous)
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState('')
  const [reading, setReading] = useState(() => isReading(message.id))
  useEffect(() => onReadingChange(() => setReading(isReading(message.id))), [message.id])
  // A new answer or a new version brings the view back to the latest.
  useEffect(() => {
    setView(message.versioni?.length || 0)
  }, [message.id, message.versioni?.length])
  // While searching, shows the version that contains the searched text.
  useEffect(() => {
    if (!query) return
    const found = versionIndex(message, query)
    if (found != null) setView(found)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the fields read are listed one by one
  }, [message.id, message.content, message.versioni, query])
  const shown = messageView(message, view)
  const latest = view >= previous
  // "Copied" goes back to the normal label after a moment.
  useEffect(() => {
    if (!copied && !shared) return
    const timer = window.setTimeout(() => {
      setCopied(false)
      setShared('')
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [copied, shared])
  if (message.role === 'user') {
    return (
      <div className="msg-in flex flex-col items-end gap-1">
        <div
          data-bolla
          className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]"
        >
          {photosOf(message).length > 0 && (
            <div className={`flex flex-wrap gap-2 ${message.content || attachmentsOf(message).length ? 'mb-2' : ''}`}>
              {photosOf(message).map((src, index) => (
                <img
                  key={`${index}-${src.length}`}
                  src={src}
                  alt=""
                  className={`rounded-xl object-cover ${photosOf(message).length > 1 ? 'h-32 w-32' : 'max-h-64'}`}
                />
              ))}
            </div>
          )}
          {attachmentsOf(message).map((doc, index) => (
            <details key={`${doc.nome}-${index}`} className="mb-2">
              <summary className="cursor-pointer text-sm text-white/70">
                {doc.nome}
                {doc.tagliato ? ` · ${labels.shortened}` : ''}
              </summary>
              <p className="selezionabile mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/60">
                {doc.testo}
              </p>
            </details>
          ))}
          {message.content}
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
          >
            {labels.edit}
          </button>
        )}
      </div>
    )
  }

  return (
    <article data-risposta className="msg-in text-[16px] leading-8 md:text-[15.5px]">
      <WorkLog shown={shown} running={streaming && latest} />
      {shown.content && <MarkdownView text={shown.content} streaming={streaming && latest} />}
      {/* Sources show once the answer is over: before that they would move at every line. */}
      {!(streaming && latest) && <Sources message={shown} />}
      {shown.error && <p className="mt-2 text-sm text-red-300">{shown.error}</p>}
      {canRetry && !streaming && previous > 0 && (
        <div className="mt-3 flex items-center gap-1" aria-label={labels.versions}>
          <button
            type="button"
            aria-label={labels.previousAnswer}
            disabled={view === 0}
            onClick={() => setView((current) => Math.max(0, current - 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs text-white/45">
            {labels.versionOf(view + 1, previous + 1)}
            {shown.modello ? ` · ${shown.modello}` : ''}
          </span>
          <button
            type="button"
            aria-label={labels.nextAnswer}
            disabled={view >= previous}
            onClick={() => setView((current) => Math.min(previous, current + 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {canRetry && latest && !!message.seguiti?.length && (
        <div className="mt-4 flex flex-col items-start gap-2.5">
          {message.seguiti.map((followUp) => (
            <button
              key={followUp}
              type="button"
              onClick={() => onFollowUp(followUp)}
              className="max-w-full rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/75 hover:bg-white/10"
            >
              {followUp}
            </button>
          ))}
        </div>
      )}
      {canRetry && latest && message.memoria?.stato === 'proposta' && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
          <p className="text-xs text-white/45">{labels.keepNote}</p>
          <ul className="mt-1 space-y-1 text-sm text-white/80">
            {message.memoria.righe.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => onMemory(true)}
              className="tono rounded-full px-3 py-1 text-xs font-medium"
            >
              {labels.keep}
            </button>
            <button
              type="button"
              onClick={() => onMemory(false)}
              className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10"
            >
              {labels.no}
            </button>
          </div>
        </div>
      )}
      {!streaming && message.automazione && <AutomationCard message={message} />}
      {!streaming && shown.content && (
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              if (!copyText(shown.content)) return
              setCopied(true)
            }}
          >
            {copied ? labels.copied : labels.copy}
          </button>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              void shareText(shown.content).then((result) => {
                if (result === 'copiato') setShared('Copiato')
              })
            }}
          >
            {shared ? labels.copied : labels.shareAnswer}
          </button>
          {canRetry && latest && (
            <button
              type="button"
              aria-pressed={reading}
              className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
              onClick={() => readAloud(message.id, shown.content, language)}
            >
              {reading ? labels.stop : labels.read}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              const name = shown.content.split('\n').find((line) => line.trim()) || labels.answerName
              void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), shown.content)
            }}
          >
            {labels.exportMarkdown}
          </button>
          <button
            type="button"
            title={labels.branch}
            onClick={() => {
              // Said on screen, not silently refused by the computer.
              if (conversation && branchBlocked(conversation.transcript, conversation.messages, message.id))
                return setBranchNote(true)
              onBranch(message.id)
            }}
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
          >
            {labels.branchShort}
          </button>
          {canRetry && <RetryMenu />}
        </div>
      )}
      {branchNote && (
        <p role="status" className="mt-1 px-2 text-xs text-white/50">
          {labels.branchBlocked}
        </p>
      )}
      {!streaming && !message.content && canRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="mt-2 rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
        >
          {labels.retry}
        </button>
      )}
    </article>
  )
}
