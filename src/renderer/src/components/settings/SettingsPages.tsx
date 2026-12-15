import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../language'
import { Credits } from './Credits'
import { DataTab } from './DataTab'
import { GeneralTab } from './GeneralTab'
import { MemoryTab } from './MemoryTab'
import { NameNote } from './NameNote'
import { ModelTab } from './ModelTab'
import { SecurityTab } from './SecurityTab'
import { PhoneTab } from './PhoneTab'
import { ToolsTab } from './ToolsTab'
import { useSettingsFrame } from './settingsFrame'
import { SettingsSearch } from './SettingsSearch'
import { applySearch, SettingsQueryContext } from './searchFilter'
import { SettingsTabContext } from './settingsState'

/**
 * The open tab, and the credits under it. Changing tab scrolls back to the top.
 *
 * @returns the scrolling part of the sheet
 */
export function SettingsPages() {
  const { testi } = useLanguage()
  const { tab, pythonMsg, setPythonMsg, query } = useSettingsFrame()
  const body = useRef<HTMLDivElement>(null)
  const [found, setFound] = useState(1)

  useEffect(() => {
    body.current?.scrollTo(0, 0)
  }, [tab])

  // Runs again when a block appears late (the programs list, the model list) while searching.
  useEffect(() => {
    const root = body.current
    if (!root) return
    /** Applies the search to the pages. */
    const run = () => setFound(applySearch(root, query))
    run()
    if (!query.trim()) return
    const watcher = new MutationObserver(run)
    watcher.observe(root, { childList: true, subtree: true, characterData: true })
    return () => watcher.disconnect()
  }, [query])

  return (
    <div ref={body} className="min-w-0 flex-1 overflow-y-auto p-4 text-sm">
      <div className="sticky -top-4 z-10 -mx-4 -mt-4 mb-3 bg-raised px-4 pb-2 pt-4">
        <SettingsSearch />
      </div>
      {query.trim() !== '' && found === 0 && (
        <p className="px-1 py-6 text-center text-sm text-white/70">{testi.impostazioni.cerca.nessuno}</p>
      )}
      <SettingsQueryContext.Provider value={query}>
        <SettingsTabContext.Provider value={tab}>
          <GeneralTab />
          <ModelTab pythonMsg={pythonMsg} setPythonMsg={setPythonMsg} />
          <MemoryTab />
          <ToolsTab />
          <PhoneTab />
          <DataTab />
          <SecurityTab />
        </SettingsTabContext.Provider>
      </SettingsQueryContext.Provider>
      {query.trim() === '' && (
        <>
          <NameNote />
          <Credits labels={testi.impostazioni.crediti} />
        </>
      )}
    </div>
  )
}
