import { useLanguage } from '../../language'
import { useSettingsFrame } from './settingsFrame'

/**
 * The save button at the bottom of Settings: switches save by themselves, the fields wait for it.
 *
 * @returns the button
 */
export function SettingsFooter() {
  const { testi } = useLanguage()
  const t = testi.impostazioni
  const { saveFailed } = useSettingsFrame()
  return (
    <div className="flex shrink-0 items-center justify-end gap-3 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {saveFailed && (
        <p role="alert" className="mr-auto text-sm text-red-300">
          {t.nonSalvato}
        </p>
      )}
      <button type="submit" className="btn btn-solid btn-lg">
        {t.salva}
      </button>
    </div>
  )
}
