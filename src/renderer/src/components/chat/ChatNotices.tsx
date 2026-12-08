import { avvisoSpento } from '../../../../shared/avviso'
import type { contestoDi } from '../../../../shared/contesto'
import { installato } from '../../../../shared/modelli'
import type { Conversation, OllamaStatus } from '../../../../shared/types'
import { Sistema } from './Sistema'

/** The lines between the messages and the composer: what is wrong, what to do, the selected quote. */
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
  contesto: ReturnType<typeof contestoDi> | null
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
          {avvisoSpento(status)}
          {onSistema && <Sistema onClick={onSistema} />}
        </p>
      )}
      {status?.online && model && (status.gestisceMemoria !== false || status.models.length > 0) && !installato(status.models, model) && (
        <p className="mb-2 px-3 text-sm text-amber-100/90">
          {status.gestisceMemoria === false
            ? `Il modello «${model}» non risulta su questo server.`
            : onSistema
              ? `Il modello «${model}» non è installato.`
              : `Il modello «${model}» non è installato sul computer.`}
          {onSistema && <Sistema onClick={onSistema} />}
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
