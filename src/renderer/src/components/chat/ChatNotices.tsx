import { offlineNotice } from '../../../../shared/offlineNotice'
import { isInstalled } from '../../../../shared/recommendedModel'
import { FixLink } from './FixLink'
import { QuoteBar } from './QuoteBar'
import { useChatAlerts, useChatCommands, useOpenChat } from './conversation'
import { useContextUse } from './useContextUse'

/**
 * The lines between the messages and the composer: what is wrong, what to do, the selected quote.
 *
 * @param props.shareNote outcome of sharing the chat
 * @param props.fileError why an attachment was refused, or empty
 * @returns only the notices that apply, possibly none
 */
export function ChatNotices({ shareNote, fileError }: { shareNote: string; fileError: string }) {
  const { conversation, status, busy } = useOpenChat()
  const { onCompact } = useChatCommands()
  const { compactError, warning, hint, onFix } = useChatAlerts()
  const { context, percent } = useContextUse()
  const model = conversation?.model ?? ''
  return (
    <>
      {status && !status.online && (
        <p className="mb-2 px-3 text-sm text-red-200/90">
          {offlineNotice(status)}
          {onFix && <FixLink onClick={onFix} />}
        </p>
      )}
      {status?.online &&
        model &&
        (status.gestisceMemoria !== false || status.models.length > 0) &&
        !isInstalled(status.models, model) && (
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
      {hint && !busy && (
        <p className="mb-2 px-3 text-xs text-white/60" role="status">
          {hint}
        </p>
      )}
      <QuoteBar />
    </>
  )
}
