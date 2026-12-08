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
 * @param props.contesto how full the model context is, null if unknown
 * @param props.percento the same as a percentage, null when it cannot be computed
 * @param props.onSistema opens the setup checklist; missing where it cannot be fixed from here
 * @param props.onCompatta shortens the chat to free some context
 * @param props.compattaErrore why compacting failed, or empty
 * @param props.chatCondivisa outcome of sharing the chat
 * @param props.erroreFile why an attachment was refused, or empty
 * @param props.avviso warning about the answer in progress
 * @param props.suggerimento hint shown once the answer is over
 * @param props.citazione text selected in a message, or empty
 * @param props.traduciCitazione asks to translate the quote
 * @param props.chiediCitazione asks about the quote
 * @returns only the notices that apply, possibly none
 */
export function ChatNotices({
  conversation,
  status,
  model,
  busy,
  contesto,
  percento,
  onSistema,
  onCompatta,
  compattaErrore,
  chatCondivisa,
  erroreFile,
  avviso,
  suggerimento,
  citazione,
  traduciCitazione,
  chiediCitazione
}: {
  conversation: Conversation | null
  status: OllamaStatus | null
  model: string
  busy: boolean
  contesto: ReturnType<typeof contextOf> | null
  percento: number | null
  onSistema?: () => void
  onCompatta: () => void
  compattaErrore: string
  chatCondivisa: string
  erroreFile: string
  avviso?: string
  suggerimento?: string
  citazione: string
  traduciCitazione: () => void
  chiediCitazione: () => void
}) {
  return (
    <>
      {status && !status.online && (
        <p className="mb-2 px-3 text-sm text-red-200/90">
          {offlineNotice(status)}
          {onSistema && <FixLink onClick={onSistema} />}
        </p>
      )}
      {status?.online && model && (status.gestisceMemoria !== false || status.models.length > 0) && !isInstalled(status.models, model) && (
        <p className="mb-2 px-3 text-sm text-amber-100/90">
          {status.gestisceMemoria === false
            ? `Il modello «${model}» non risulta su questo server.`
            : onSistema
              ? `Il modello «${model}» non è installato.`
              : `Il modello «${model}» non è installato sul computer.`}
          {onSistema && <FixLink onClick={onSistema} />}
        </p>
      )}
      {contesto?.quasiPieno && !busy && (conversation?.messages.length ?? 0) >= 2 && (
        <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
          <p className="min-w-0 flex-1 text-xs leading-5 text-amber-100/90">
            {percento == null
              ? 'Questa chat è molto lunga.'
              : `Contesto pieno al ${percento}%. Oltre il limite il modello perde i messaggi più vecchi.`}
          </p>
          <button
            type="button"
            onClick={onCompatta}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80"
          >
            Compatta
          </button>
        </div>
      )}
      {compattaErrore && <p className="mb-2 px-3 text-xs text-red-300">{compattaErrore}</p>}
      {chatCondivisa === 'Copiato' && <p className="mb-2 px-3 text-xs text-white/55">Chat copiata.</p>}
      {erroreFile && <p className="mb-2 px-3 text-xs text-red-300">{erroreFile}</p>}
      {avviso && busy && <p className="mb-2 px-3 text-xs text-amber-100/90">{avviso}</p>}
      {suggerimento && !busy && <p className="mb-2 px-3 text-xs text-white/60" role="status">{suggerimento}</p>}
      {citazione && (
        <div className="mb-2 flex flex-wrap items-center gap-2 px-3">
          <p className="min-w-0 flex-1 truncate text-xs text-white/55">«{citazione}»</p>
          <button
            type="button"
            disabled={busy}
            onClick={traduciCitazione}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 disabled:opacity-40"
          >
            Traduci
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={chiediCitazione}
            className="tono shrink-0 rounded-full px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Chiedi su questo
          </button>
        </div>
      )}
    </>
  )
}
