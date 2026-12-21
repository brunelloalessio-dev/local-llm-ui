import { useCallback, useEffect, useState } from 'react'
import type { McpServerView } from '../../../../shared/mcp'
import { useLanguage } from '../../language'
import { McpAddForm } from './McpAddForm'
import { McpImport } from './McpImport'
import { McpListContext } from './mcpList'
import { McpServerBox } from './McpServerBox'
import { SettingsGroup } from './SettingsGroup'
import { useMayChange, useSettingsTab } from './settingsState'
import { CalendarSetting } from './CalendarSetting'
import { CalendarFeedSetting } from './CalendarFeedSetting'
import { TelegramSetting } from './TelegramSetting'
import { CodeRunSetting } from './CodeRunSetting'
import { FilesWriteSetting } from './FilesWriteSetting'
import { SettingsBlock } from './SettingsBlock'
import { TabPanel } from './TabPanel'

/**
 * The Tools tab: what the model may use on this computer (calendar, programs, file changes,
 * Telegram), then the external programs, each with a switch, and how to add one.
 * The external programs apply at once, without Save.
 * ! Only in the computer's window. The programs are started when the tab is first opened.
 *
 * @returns the tab; from a paired computer with the permission only Telegram, on other devices nothing
 */
export function ToolsTab() {
  const words = useLanguage().testi.tools
  const titles = useLanguage().testi.impostazioni.titoli
  const open = useSettingsTab() === 'strumenti'
  const [servers, setServers] = useState<McpServerView[] | null>(null)
  const [error, setError] = useState('')

  const change = useCallback(async (run: () => Promise<McpServerView[]>) => {
    setError('')
    try {
      setServers(await run())
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message.replace(/^.*Error: /, '') : String(reason))
      return false
    }
  }, [])

  useEffect(() => {
    const api = window.lume.mcp
    if (open && api) void api.list().then(setServers)
  }, [open])

  const services = useMayChange('services')
  const telegram = (
    <SettingsBlock title={titles.telegram}>
      <TelegramSetting />
    </SettingsBlock>
  )
  // From a paired computer only Telegram: programs, files, calendar and external tools stay at the server.
  if (!window.lume.mcp) return services ? <TabPanel id="strumenti">{telegram}</TabPanel> : null
  return (
    <TabPanel id="strumenti">
      <SettingsBlock title={titles.calendario}>
        {/Mac/.test(navigator.platform) ? <CalendarSetting /> : <CalendarFeedSetting />}
      </SettingsBlock>
      <SettingsBlock title={titles.programmi}>
        <div className="space-y-3">
          <CodeRunSetting />
          <FilesWriteSetting />
        </div>
      </SettingsBlock>
      {telegram}
      <McpListContext.Provider value={{ servers, change }}>
        <SettingsGroup title={titles.esterni}>
          <div className="px-4 py-3">
            <span className="block">{words.title}</span>
            <p className="text-xs leading-5 text-white/70">{`${words.intro} ${words.rules}`}</p>
          </div>
          {servers === null && <p className="px-4 py-3 text-xs text-white/70">{words.loading}</p>}
          {servers?.map((server) => (
            <McpServerBox key={server.id} server={server} />
          ))}
          <McpAddForm />
          <McpImport />
        </SettingsGroup>
        {error && <p className="px-1 text-xs text-red-300">{error}</p>}
      </McpListContext.Provider>
    </TabPanel>
  )
}
