import type { ReactNode } from 'react'
import type { Scheda } from './tabs'

/**
 * The content of one tab of Settings.
 *
 * @param props.id tab this content belongs to
 * @param props.scelta tab open now
 * @param props.children the settings of the tab
 * @returns a section, hidden when it is not the open tab
 */
export function Pannello({ id, scelta, children }: { id: Scheda; scelta: Scheda; children: ReactNode }) {
  // ! Closed tabs stay in the page: the save button validates their fields too.
  return (
    <section data-scheda={id} className={id === scelta ? 'space-y-3' : 'hidden'}>
      {children}
    </section>
  )
}
