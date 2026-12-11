import { app } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'

/**
 * Where a small program of the Mac is: in the app's resources, or built from `native/` (`npm run build:calendar`).
 *
 * @param name the program, as `calendar-helper` or `vision-helper`
 * @returns its path, or null when it is not there (Windows, or not built)
 */
export function nativeHelperPath(name: string): string | null {
  if (process.platform !== 'darwin') return null
  const path = app.isPackaged ? join(process.resourcesPath, name) : join(app.getAppPath(), 'build', 'native', name)
  return existsSync(path) ? path : null
}
