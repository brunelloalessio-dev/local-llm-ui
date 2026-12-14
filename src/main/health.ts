import { statSync } from 'node:fs'
import { app } from 'electron'
import { recentErrors } from './errorLog'
import { ollamaStatus } from './ollama'
import { filePath } from './storage/disk'
import { getSettings, sortedConversations } from './store'
import { savedServers } from './mcp/servers'
import type { HealthReport } from '../shared/health'
import { memoryUse } from '../shared/modelFallback'

/**
 * Looks at how Fioca is doing: version, model, size of the data and what is switched on.
 * ! Nothing that names a chat or a place: the answer may be shown to a phone.
 *
 * @returns the report
 */
export async function healthReport(): Promise<HealthReport> {
  const settings = getSettings()
  const status = await ollamaStatus(settings).catch(() => null)
  let dataBytes = 0
  try {
    dataBytes = statSync(filePath()).size
  } catch {
    // No file yet: a computer just installed.
  }
  return {
    version: app.getVersion(),
    platform: process.platform,
    modelOnline: Boolean(status?.online),
    modelLoaded: status?.loaded[0] ?? '',
    memory: memoryUse(status) ?? undefined,
    chats: sortedConversations().length,
    dataBytes,
    switches: {
      telegram: settings.telegramOn,
      calendar: settings.calendarOn || Boolean(settings.calendarUrl),
      reminders: settings.remindersOn,
      code: settings.codeRunOn,
      files: settings.filesWriteOn,
      mcp: savedServers().length > 0,
      homeNetwork: !settings.soloMac
    },
    lastError: recentErrors()[0] ?? null
  }
}
