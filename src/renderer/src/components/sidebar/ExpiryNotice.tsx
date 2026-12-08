import { howToKeep, expirySentence } from '../../../../shared/retention'
import { useExpiry } from './sidebarState'

/**
 * The box above the chat, a few days before an automatic deletion.
 * With no props: it reads `useExpiry`.
 *
 * @returns the box
 */
export function ExpiryNotice() {
  const { list, pinnedCount, onShow, onDismiss } = useExpiry()
  return (
    <section aria-label="Chat che si cancellano" className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-[#e7a33a]/40 bg-[#e7a33a]/[0.08] px-4 py-3">
        <p className="text-sm font-medium text-white/90">{expirySentence(list)}</p>
        <p className="mt-0.5 text-xs leading-5 text-white/65">
          Succede quando Fioca si riapre sul computer. {howToKeep(list.length, pinnedCount)}
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onShow} className="tono press rounded-full px-3 py-1.5 text-xs font-medium">
            Guarda quali
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="press rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
          >
            Va bene
          </button>
        </div>
      </div>
    </section>
  )
}
