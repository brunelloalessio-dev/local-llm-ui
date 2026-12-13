import { useCallback, useEffect, useState } from 'react'
import type { McpServerView } from '../../../../shared/mcp'
import { useLanguage } from '../../language'
import { McpAddForm } from './McpAddForm'
import { McpListContext } from './mcpList'
import { McpServerBox } from './McpServerBox'
import { SettingsGroup } from './SettingsGroup'
import { isOnServer, useSettingsTab } from './settingsState'
import { CalendarSetting } from './CalendarSetting'
import { CalendarFeedSetting } from './CalendarFeedSetting'
import { TelegramSetting } from './TelegramSetting'
import { CodeRunSetting } from './CodeRunSetting'
import { FilesWriteSetting } from './FilesWriteSetting'
import { TabPanel } from './TabPanel'

/**
 * The Tools tab: what the model may use on this computer (calendar, programs, file changes,
 * Telegram), then the external programs, each with a switch, and how to add one.
 * The external programs apply at once, without Save.
 * ! Only in the computer's window. The programs are started when the tab is first opened.
 *
 * @returns the tab, empty on other devices
 */
export function ToolsTab() {
  const words = useLanguage().testi.tools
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

  if (!window.lume.mcp) return null
  return (
    <TabPanel id="strumenti">
      {isOnServer() && (/Mac/.test(navigator.platform) ? <CalendarSetting /> : <CalendarFeedSetting />)}
      {isOnServer() && <CodeRunSetting />}
      {isOnServer() && <FilesWriteSetting />}
      {isOnServer() && <TelegramSetting />}
      <McpListContext.Provider value={{ servers, change }}>
        <SettingsGroup>
          <div className="px-4 py-3">
            <span className="block">{words.title}</span>
            <p className="text-xs leading-5 text-white/70">{`${words.intro} ${words.rules}`}</p>
          </div>
          {servers === null && <p className="px-4 py-3 text-xs text-white/70">{words.loading}</p>}
          {servers?.map((server) => (
            <McpServerBox key={server.id} server={server} />
          ))}
          <McpAddForm />
        </SettingsGroup>
        {error && <p className="px-1 text-xs text-red-300">{error}</p>}
      </McpListContext.Provider>
    </TabPanel>
  )
}
