import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { UiMessage } from '../../../../shared/types'
import { MarkdownView } from './MarkdownView'
import { isReading, readAloud, onReadingChange } from '../../readAloud'
import { versionIndex, messageView } from './messages'
import { shareText, copyText } from './share'
import { Sources } from './Sources'
import { WorkLog } from './WorkLog'

/**
 * One message of the chat: the bubble of the user, or the answer with its work, sources,
 * versions, follow-up questions, notes to keep and buttons.
 *
 * @param props.message the message
 * @param props.streaming true while this answer is being written
 * @param props.activity what the computer says it is doing, or empty
 * @param props.canEdit whether the user message can be edited
 * @param props.canRetry whether the answer can be redone; it also unlocks versions, follow-ups,
 *   notes and reading aloud
 * @param props.query text searched in the chat, or empty
 * @param props.onEdit edits this message
 * @param props.onRetry asks for the answer again
 * @param props.onFollowUp sends one of the suggested follow-ups
 * @param props.onMemory keeps (true) or discards (false) the proposed notes
 * @returns the user bubble or the answer
 */
export function Message({
  message,
  streaming,
  activity,
  canEdit,
  canRetry,
  query,
  onEdit,
  onRetry,
  onFollowUp,
  onMemory
}: {
  message: UiMessage
  streaming: boolean
  activity: string
  canEdit: boolean
  canRetry: boolean
  query: string
  onEdit: () => void
  onRetry: () => void
  onFollowUp: (text: string) => void
  onMemory: (keep: boolean) => void
}) {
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
        <div data-bolla className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]">
          {message.image && (
            <img
              src={message.image}
              alt=""
              className={`max-h-64 rounded-xl object-cover ${message.content || attachmentsOf(message).length ? 'mb-2' : ''}`}
            />
          )}
          {attachmentsOf(message).map((doc, index) => (
            <details key={`${doc.nome}-${index}`} className="mb-2">
              <summary className="cursor-pointer text-sm text-white/70">
                {doc.nome}
                {doc.tagliato ? ' · testo accorciato' : ''}
              </summary>
              <p className="selezionabile mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/60">{doc.testo}</p>
            </details>
          ))}
          {message.content}
        </div>
        {canEdit && (
          <button type="button" onClick={onEdit} className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
            Modifica
          </button>
        )}
      </div>
    )
  }

  return (
    <article data-risposta className="msg-in text-[16px] leading-8 md:text-[15.5px]">
      <WorkLog
        traces={shown.traces || []}
        running={streaming && latest}
        written={Boolean(shown.content)}
        activity={activity}
        messageId={message.id}
        thinking={shown.thinking || ''}
        reasonedFor={shown.ragionato}
      />
      {shown.content && <MarkdownView text={shown.content} streaming={streaming && latest} />}
      {/* Sources show once the answer is over: before that they would move at every line. */}
      {!(streaming && latest) && <Sources message={shown} />}
      {shown.error && <p className="mt-2 text-sm text-red-300">{shown.error}</p>}
      {canRetry && !streaming && previous > 0 && (
        <div className="mt-3 flex items-center gap-1" aria-label="Versioni della risposta">
          <button
            type="button"
            aria-label="Risposta precedente"
            disabled={view === 0}
            onClick={() => setView((current) => Math.max(0, current - 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs text-white/45">
            {view + 1} di {previous + 1}
          </span>
          <button
            type="button"
            aria-label="Risposta successiva"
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
          <p className="text-xs text-white/45">Tenere in nota?</p>
          <ul className="mt-1 space-y-1 text-sm text-white/80">
            {message.memoria.righe.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => onMemory(true)} className="tono rounded-full px-3 py-1 text-xs font-medium">
              Tieni
            </button>
            <button type="button" onClick={() => onMemory(false)} className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10">
              No
            </button>
          </div>
        </div>
      )}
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
            {copied ? 'Copiato' : 'Copia'}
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
            {shared || 'Condividi'}
          </button>
          {canRetry && latest && (
            <button
              type="button"
              aria-pressed={reading}
              className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
              onClick={() => readAloud(message.id, shown.content)}
            >
              {reading ? 'Stop' : 'Leggi'}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              const name = shown.content.split('\n').find((line) => line.trim()) || 'risposta'
              void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), shown.content)
            }}
          >
            Esporta .md
          </button>
          {canRetry && (
            <button type="button" onClick={onRetry} className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
              Rifai
            </button>
          )}
        </div>
      )}
      {!streaming && !message.content && canRetry && (
        <button type="button" onClick={onRetry} className="mt-2 rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white">
          Rifai
        </button>
      )}
    </article>
  )
}
