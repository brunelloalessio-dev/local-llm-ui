import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { attachmentsOf } from '../../../../shared/attachments'
import type { UiMessage } from '../../../../shared/types'
import { MarkdownView } from './MarkdownView'
import { isReading, readAloud, onReadingChange } from '../../readAloud'
import { indiceVersione, vistaMessaggio } from './messages'
import { condividiTesto, copiaTesto } from './share'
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
 * @param props.onSeguito sends one of the suggested follow-ups
 * @param props.onMemoria keeps (true) or discards (false) the proposed notes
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
  onSeguito,
  onMemoria
}: {
  message: UiMessage
  streaming: boolean
  activity: string
  canEdit: boolean
  canRetry: boolean
  query: string
  onEdit: () => void
  onRetry: () => void
  onSeguito: (text: string) => void
  onMemoria: (tieni: boolean) => void
}) {
  // Older versions of a redone answer; the index equal to their number is the current one.
  const precedenti = message.versioni?.length || 0
  const [vista, setVista] = useState(precedenti)
  const [copied, setCopied] = useState(false)
  const [condiviso, setCondiviso] = useState('')
  const [letta, setLetta] = useState(() => isReading(message.id))
  useEffect(() => onReadingChange(() => setLetta(isReading(message.id))), [message.id])
  // A new answer or a new version brings the view back to the latest.
  useEffect(() => {
    setVista(message.versioni?.length || 0)
  }, [message.id, message.versioni?.length])
  // While searching, shows the version that contains the searched text.
  useEffect(() => {
    if (!query) return
    const trovata = indiceVersione(message, query)
    if (trovata != null) setVista(trovata)
  }, [message.id, message.content, message.versioni, query])
  const mostrato = vistaMessaggio(message, vista)
  const ultima = vista >= precedenti
  // "Copied" goes back to the normal label after a moment.
  useEffect(() => {
    if (!copied && !condiviso) return
    const timer = window.setTimeout(() => {
      setCopied(false)
      setCondiviso('')
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [copied, condiviso])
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
        traces={mostrato.traces || []}
        running={streaming && ultima}
        written={Boolean(mostrato.content)}
        activity={activity}
        messageId={message.id}
        thinking={mostrato.thinking || ''}
        reasonedFor={mostrato.ragionato}
      />
      {mostrato.content && <MarkdownView text={mostrato.content} streaming={streaming && ultima} />}
      {/* Sources show once the answer is over: before that they would move at every line. */}
      {!(streaming && ultima) && <Sources message={mostrato} />}
      {mostrato.error && <p className="mt-2 text-sm text-red-300">{mostrato.error}</p>}
      {canRetry && !streaming && precedenti > 0 && (
        <div className="mt-3 flex items-center gap-1" aria-label="Versioni della risposta">
          <button
            type="button"
            aria-label="Risposta precedente"
            disabled={vista === 0}
            onClick={() => setVista((corrente) => Math.max(0, corrente - 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs text-white/45">
            {vista + 1} di {precedenti + 1}
          </span>
          <button
            type="button"
            aria-label="Risposta successiva"
            disabled={vista >= precedenti}
            onClick={() => setVista((corrente) => Math.min(precedenti, corrente + 1))}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {canRetry && ultima && !!message.seguiti?.length && (
        <div className="mt-4 flex flex-col items-start gap-2.5">
          {message.seguiti.map((testo) => (
            <button
              key={testo}
              type="button"
              onClick={() => onSeguito(testo)}
              className="max-w-full rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/75 hover:bg-white/10"
            >
              {testo}
            </button>
          ))}
        </div>
      )}
      {canRetry && ultima && message.memoria?.stato === 'proposta' && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
          <p className="text-xs text-white/45">Tenere in nota?</p>
          <ul className="mt-1 space-y-1 text-sm text-white/80">
            {message.memoria.righe.map((riga) => (
              <li key={riga}>{riga}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => onMemoria(true)} className="tono rounded-full px-3 py-1 text-xs font-medium">
              Tieni
            </button>
            <button type="button" onClick={() => onMemoria(false)} className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10">
              No
            </button>
          </div>
        </div>
      )}
      {!streaming && mostrato.content && (
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              if (!copiaTesto(mostrato.content)) return
              setCopied(true)
            }}
          >
            {copied ? 'Copiato' : 'Copia'}
          </button>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              void condividiTesto(mostrato.content).then((esito) => {
                if (esito === 'copiato') setCondiviso('Copiato')
              })
            }}
          >
            {condiviso || 'Condividi'}
          </button>
          {canRetry && ultima && (
            <button
              type="button"
              aria-pressed={letta}
              className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
              onClick={() => readAloud(message.id, mostrato.content)}
            >
              {letta ? 'Stop' : 'Leggi'}
            </button>
          )}
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
            onClick={() => {
              const name = mostrato.content.split('\n').find((line) => line.trim()) || 'risposta'
              void window.lume.exportMarkdown(name.replace(/^#+\s*/, ''), mostrato.content)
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
