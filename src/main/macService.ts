import { app, ipcMain } from 'electron'
import { execFile } from 'child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { SERVICE_NAME, serviceInfoPlist, serviceWorkflowPlist } from '../shared/macService'

/** The bundle in the user's Services folder (mac only). */
function bundlePath(): string {
  return join(app.getPath('home'), 'Library', 'Services', `${SERVICE_NAME}.workflow`)
}

/**
 * Whether the Quick Action «Chiedi a Fioca» is in the Services menu. Always false off the Mac.
 *
 * @returns true when the workflow is installed
 */
export function macServiceInstalled(): boolean {
  return process.platform === 'darwin' && existsSync(bundlePath())
}

/**
 * Installs or removes the Quick Action, and asks macOS to read the Services folder again.
 *
 * @param on true to install, false to remove
 * @returns whether the action is installed afterwards
 */
export function setMacService(on: unknown): boolean {
  if (process.platform !== 'darwin' || typeof on !== 'boolean') return macServiceInstalled()
  try {
    const dir = bundlePath()
    rmSync(dir, { recursive: true, force: true })
    if (on) {
      mkdirSync(join(dir, 'Contents'), { recursive: true })
      writeFileSync(join(dir, 'Contents', 'Info.plist'), serviceInfoPlist())
      writeFileSync(join(dir, 'Contents', 'document.wflow'), serviceWorkflowPlist())
    }
    // The menu updates on its own after a while; this makes it immediate. Failure is harmless.
    execFile('/System/Library/CoreServices/pbs', ['-update'], () => undefined)
  } catch {
    // Folder not writable: the state below tells the truth.
  }
  return macServiceInstalled()
}

// Self-registering, like `openAddress.ts`: the window asks, nothing else does. Never in `operations.ts`.
ipcMain.handle('service:state', () => macServiceInstalled())
ipcMain.handle('service:set', (_event, on: unknown) => setMacService(on))
