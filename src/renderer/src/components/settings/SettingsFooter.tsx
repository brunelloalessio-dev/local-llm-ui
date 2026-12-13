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
        className="min-h-9 py-1 rounded-full px-4 text-sm text-white hover:bg-white/10"
      >
        {t.annulla}
      </button>
      <button type="submit" className="btn btn-solid btn-lg">
        {t.salva}
      </button>
    </div>
  )
}
