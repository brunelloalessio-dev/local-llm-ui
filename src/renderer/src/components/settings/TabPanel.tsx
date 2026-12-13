import type { ReactNode } from 'react'
import { useLanguage } from '../../language'
import { useSettingsQuery } from './searchFilter'
import { useSettingsTab } from './settingsState'
import type { SettingsTab } from './tabs'

/**
 * The content of one tab of Settings.
 *
 * @param props.id tab this content belongs to
 * @param props.children the settings of the tab
 * @returns a section, hidden when it is not the open tab (all are shown while searching)
 */
export function TabPanel({ id, children }: { id: SettingsTab; children: ReactNode }) {
  const selected = useSettingsTab()
  const searching = useSettingsQuery().trim() !== ''
  const name = useLanguage().testi.impostazioni.schede[id]
  // ! Closed tabs stay in the page: the save button validates their fields too.
  // While searching every tab is open and `applySearch` hides what does not answer.
  return (
    <section data-scheda={id} className={searching || id === selected ? 'space-y-3' : 'hidden'}>
      {searching && (
        <h2 data-keep="" className="px-1 pt-2 text-sm font-medium">
          {name}
        </h2>
      )}
      {children}
    </section>
  )
}
