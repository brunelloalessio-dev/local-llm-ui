import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'

/**
 * Cancel and save, at the bottom of Settings.
 *
 * @returns the two buttons
 */
export function SettingsFooter() {
  const { testi } = useLanguage()
  const onClose = useCloseSheet()
  const t = testi.impostazioni
  return (
    <div className="flex shrink-0 justify-end gap-2 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onClose}
        className="rounded-full px-4 py-2 text-sm text-white/70 hover:bg-white/10"
      >
        {t.annulla}
      </button>
      <button type="submit" className="tono rounded-full px-4 py-2 text-sm font-medium">
        {t.salva}
      </button>
    </div>
  )
}
