import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'

/**
 * The title of Settings and the button that closes the sheet.
 *
 * @returns the title row
 */
export function SettingsHeader() {
  const { testi } = useLanguage()
  const onClose = useCloseSheet()
  const t = testi.impostazioni
  return (
    <div className="flex shrink-0 items-center justify-between px-5 pb-3 sm:pt-4">
      <h2 className="text-lg font-semibold">{t.titolo}</h2>
      <button
        type="button"
        onClick={onClose}
        className="min-h-9 py-1 rounded-lg px-2 text-sm text-white hover:bg-white/10"
        aria-label={t.chiudi}
      >
        {t.chiudi}
      </button>
    </div>
  )
}
