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
      <div className="rounded-2xl border border-[#e7a33a]/40 bg-[#e7a33a]/[0.08] px-4 py-3">
        <p className="text-sm font-medium text-white/90">{expirySentence(list, texts)}</p>
        <p className="mt-0.5 text-xs leading-5 text-white/65">
          {texts.onReopen} {howToKeep(list.length, pinnedCount, texts)}
        </p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onShow} className="tono press rounded-full px-3 py-1.5 text-xs font-medium">
            {texts.show}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="press rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
          >
            {texts.ok}
          </button>
        </div>
      </div>
    </section>
  )
}
