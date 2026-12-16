// Finds the Ollama program on this computer and opens it, for the checklist of the first start.
import { shell } from 'electron'
import { existsSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'

/**
 * Where the Ollama program is, if it is installed in the usual place.
 *
 * @returns the path of the app (Mac) or of the tray program (Windows), or null
 */
export function ollamaAppPath(): string | null {
  const candidates =
    process.platform === 'darwin'
      ? ['/Applications/Ollama.app', join(homedir(), 'Applications', 'Ollama.app')]
      : process.platform === 'win32'
        ? [join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama app.exe')]
        : []
  return candidates.find((path) => existsSync(path)) ?? null
}

/**
 * Opens the Ollama program. Does nothing when it is not installed.
 *
 * @returns nothing
 */
export async function openOllamaApp(): Promise<void> {
  const path = ollamaAppPath()
  if (path) await shell.openPath(path)
}
