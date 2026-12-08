import type { ReactNode } from 'react'
import type { SettingsTab } from './tabs'

/**
 * The content of one tab of Settings.
 *
 * @param props.id tab this content belongs to
 * @param props.selected tab open now
 * @param props.children the settings of the tab
 * @returns a section, hidden when it is not the open tab
 */
export function TabPanel({ id, selected, children }: { id: SettingsTab; selected: SettingsTab; children: ReactNode }) {
  // ! Closed tabs stay in the page: the save button validates their fields too.
  return (
    <section data-scheda={id} className={id === selected ? 'space-y-3' : 'hidden'}>
      {children}
    </section>
  )
}
