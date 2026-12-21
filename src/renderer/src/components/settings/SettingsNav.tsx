import { useLanguage } from '../../language'
import { ChoiceNameContext } from '../common/choiceName'
import { Select } from '../common/Select'
import { useSettingsFrame } from './settingsFrame'
import { useMayChange } from './settingsState'
import { TABS, type SettingsTab } from './tabs'

/**
 * The tabs of Settings: a menu on a phone and a column on a wide screen.
 *
 * @returns the navigation
 */
export function SettingsNav() {
  const { testi } = useLanguage()
  const { tab, setTab } = useSettingsFrame()
  const services = useMayChange('services')
  const visible = TABS.filter(([id]) => id !== 'strumenti' || window.lume.mcp || services)
  return (
    <>
      {/* On a phone one menu lists every section: a row that scrolls hides the last ones. */}
      <div className="shrink-0 border-b border-white/10 p-2 sm:hidden">
        <ChoiceNameContext.Provider value={{ label: testi.impostazioni.sezione, wide: true }}>
          <Select
            value={tab}
            options={visible.map(([id]) => [id, testi.impostazioni.schede[id]])}
            onChange={(id) => setTab(id as SettingsTab)}
          />
        </ChoiceNameContext.Provider>
      </div>
      <nav className="hidden shrink-0 gap-1 border-r border-white/10 p-3 sm:flex sm:w-44 sm:flex-col">
        {visible.map(([id, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex min-h-9 items-center gap-2 rounded-lg px-3 py-1 text-sm ${tab === id ? 'bg-white/10 text-white' : 'text-white hover:bg-white/5'}`}
          >
            <Icon size={16} aria-hidden="true" />
            {testi.impostazioni.schede[id]}
          </button>
        ))}
      </nav>
    </>
  )
}
