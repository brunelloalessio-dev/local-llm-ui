import { offlineNotice } from '../../../../shared/offlineNotice'
import type { contextOf } from '../../../../shared/context'
import { isInstalled } from '../../../../shared/recommendedModel'
import type { Conversation, OllamaStatus } from '../../../../shared/types'
import { FixLink } from './FixLink'

/**
 * The lines between the messages and the composer: what is wrong, what to do, the selected quote.
 *
 * @param props.conversation the open chat, or null for a new one
 * @param props.status state of the model server, null while unknown
 * @param props.model the model chosen for this chat
 * @param props.busy true while an answer is being written
 * @param props.context how full the model context is, null if unknown
 * @param props.percent the same as a percentage, null when it cannot be computed
 * @param props.onFix opens the setup checklist; missing where it cannot be fixed from here
 * @param props.onCompact shortens the chat to free some context
 * @param props.compactError why compacting failed, or empty
 * @param props.shareNote outcome of sharing the chat
 * @param props.fileError why an attachment was refused, or empty
 * @param props.warning warning about the answer in progress
 * @param props.hint hint shown once the answer is over
 * @param props.quote text selected in a message, or empty
 * @param props.translateQuote asks to translate the quote
 * @param props.askAboutQuote asks about the quote
 * @returns only the notices that apply, possibly none
 */
export function ChatNotices({
  conversation,
  status,
  model,
  busy,
  context,
  percent,
  onFix,
  onCompact,
  compactError,
  shareNote,
  fileError,
  warning,
  hint,
  quote,
  translateQuote,
  askAboutQuote
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  model: string
  busy: boolean
  context: ReturnType<typeof contextOf> | null
  percent: number | null
  onFix?: () => void
  onCompact: () => void
  compactError: string
  shareNote: string
  fileError: string
  warning?: string
  hint?: string
  quote: string
  translateQuote: () => void
  askAboutQuote: () => void
}) {
  return (
    <>
      {status && !status.online && (
        <p className="mb-2 px-3 text-sm text-red-200/90">
          {offlineNotice(status)}
          {onFix && <FixLink onClick={onFix} />}
        </p>
      )}
      {status?.online && model && (status.gestisceMemoria !== false || status.models.length > 0) && !isInstalled(status.models, model) && (
        <p className="mb-2 px-3 text-sm text-amber-100/90">
          {status.gestisceMemoria === false
            ? `Il modello «${model}» non risulta su questo server.`
            : onFix
              ? `Il modello «${model}» non è installato.`
              : `Il modello «${model}» non è installato sul computer.`}
          {onFix && <FixLink onClick={onFix} />}
        </p>
      )}
      {context?.quasiPieno && !busy && (conversation?.messages.length ?? 0) >= 2 && (
        <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
          <p className="min-w-0 flex-1 text-xs leading-5 text-amber-100/90">
            {percent == null
              ? 'Questa chat è molto lunga.'
              : `Contesto pieno al ${percent}%. Oltre il limite il modello perde i messaggi più vecchi.`}
          </p>
          <button
            type="button"
            onClick={onCompact}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80"
          >
            Compatta
          </button>
        </div>
      )}
      {compactError && <p className="mb-2 px-3 text-xs text-red-300">{compactError}</p>}
      {shareNote === 'Copiato' && <p className="mb-2 px-3 text-xs text-white/55">Chat copiata.</p>}
      {fileError && <p className="mb-2 px-3 text-xs text-red-300">{fileError}</p>}
      {warning && busy && <p className="mb-2 px-3 text-xs text-amber-100/90">{warning}</p>}
      {hint && !busy && <p className="mb-2 px-3 text-xs text-white/60" role="status">{hint}</p>}
      {quote && (
        <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
          <p className="min-w-0 flex-1 truncate text-xs text-white/55">«{quote}»</p>
          <button
            type="button"
            disabled={busy}
            onClick={translateQuote}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 disabled:opacity-40"
          >
            Traduci
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={askAboutQuote}
            className="tono shrink-0 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Chiedi su questo
          </button>
        </div>
      )}
    </>
  )
}
