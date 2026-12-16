import { useLanguage } from '../../language'

/**
 * The save button at the bottom of Settings: switches save by themselves, the fields wait for it.
 *
 * @returns the button
 */
export function SettingsFooter() {
  const { testi } = useLanguage()
  const t = testi.impostazioni
  return (
    <div className="flex shrink-0 justify-end gap-2 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button type="submit" className="btn btn-solid btn-lg">
        {t.salva}
      </button>
    </div>
  )
}
