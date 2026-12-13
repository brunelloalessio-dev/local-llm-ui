import { useEffect, useRef } from 'react'
import { useLanguage } from '../../language'
import { AppearanceSettings } from './AppearanceSettings'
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
import { SettingsTabContext } from './settingsState'

/**
 * The open tab, and the credits under it. Changing tab scrolls back to the top.
 *
 * @returns the scrolling part of the sheet
 */
export function SettingsPages() {
  const { testi } = useLanguage()
  const { tab, pythonMsg, setPythonMsg } = useSettingsFrame()
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    body.current?.scrollTo(0, 0)
  }, [tab])

  return (
    <div ref={body} className="min-w-0 flex-1 overflow-y-auto p-4 text-sm">
      <SettingsTabContext.Provider value={tab}>
        <GeneralTab />
        <AppearanceSettings />
        <ModelTab pythonMsg={pythonMsg} setPythonMsg={setPythonMsg} />
        <MemoryTab />
        <ToolsTab />
        <PhoneTab />
        <DataTab />
        <SecurityTab />
      </SettingsTabContext.Provider>
      <NameNote />
      <Credits labels={testi.impostazioni.crediti} />
    </div>
  )
}
