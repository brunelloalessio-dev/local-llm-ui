import { howToKeep, expirySentence } from '../../../../shared/retention'
import { useLanguage } from '../../language'
import { useExpiry } from './sidebarState'

/**
 * The box above the chat, a few days before an automatic deletion.
 * With no props: it reads `useExpiry`.
 *
 * @returns the box
 */
export function ExpiryNotice() {
  const { list, pinnedCount, onShow, onDismiss } = useExpiry()
  const texts = useLanguage().testi.expiry
  return (
    <section aria-label={texts.region} className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-accent/40 bg-accent/[0.08] px-4 py-3">
        <p className="text-sm font-medium text-white/90">{expirySentence(list, texts)}</p>
        <p className="mt-0.5 text-xs leading-5 text-white/70">
          {texts.onReopen} {howToKeep(list.length, pinnedCount, texts)}
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onShow} className="btn btn-solid press">
            {texts.show}
          </button>
          <button type="button" onClick={onDismiss} className="press btn btn-outline">
            {texts.ok}
          </button>
        </div>
      </div>
    </section>
  )
}
