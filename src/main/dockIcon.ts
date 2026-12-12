import { app } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'

/**
 * The Dock icon to set while developing.
 *
 * @returns the image path, or null when nothing has to be set
 */
export function dockIcon(): string | null {
  // The installed app uses the bundle icon, which macOS cuts into a squircle. setIcon shows the
  // bitmap as it is, so only in development do we pass the already shaped image.
  if (app.isPackaged || process.platform !== 'darwin') return null
  const candidates = [join(app.getAppPath(), 'build', 'icon-dock.png'), join(process.cwd(), 'build', 'icon-dock.png')]
  return candidates.find((path) => existsSync(path)) ?? null
}
