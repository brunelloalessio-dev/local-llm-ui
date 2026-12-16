import { useState } from 'react'
import { useLanguage } from '../../language'
import { useSettingsFrame } from './settingsFrame'
import { TABS } from './tabs'

/**
 * The tabs of Settings, in a row on a phone and in a column on a wide screen.
 *
 * @returns the navigation
 */
export function SettingsNav() {
  const { testi } = useLanguage()
  const { tab, setTab } = useSettingsFrame()
  // On a phone the row scrolls: a fade on the right says there are more tabs until the end is reached.
  const [more, setMore] = useState(true)
  return (
    <nav
      onScroll={(event) =>
        setMore(event.currentTarget.scrollLeft + event.currentTarget.clientWidth < event.currentTarget.scrollWidth - 4)
      }
      className={`tabs-row ${more ? 'tabs-row-more' : ''} flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:p-3`}
    >
      {TABS.filter(([id]) => id !== 'strumenti' || window.lume.mcp).map(([id, Icon]) => (
        <button
          key={id}
          type="button"
          onClick={() => setTab(id)}
          aria-current={tab === id ? 'page' : undefined}
          className={`flex flex-auto shrink-0 items-center justify-center gap-2 rounded-lg min-h-9 px-3 py-1 text-sm sm:flex-none sm:justify-start ${tab === id ? 'bg-white/10 text-white' : 'text-white hover:bg-white/5'}`}
        >
          <Icon size={16} className="hidden sm:block" aria-hidden="true" />
          {testi.impostazioni.schede[id]}
        </button>
      ))}
    </nav>
  )
}
