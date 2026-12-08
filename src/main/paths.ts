import { app } from 'electron'
import { mkdirSync } from 'fs'
import { join, resolve } from 'path'

/**
 * Whether this is a development or test copy. Those do not touch the installed app's chats:
 * they have their own data folder, port and project notes.
 * LUME_DATI chooses the folder, LUME_PORTA the port.
 *
 * @returns true when not packaged or when LUME_DATI is set
 */
export function isTestCopy(): boolean {
  return !app.isPackaged || Boolean(process.env.LUME_DATI)
}

/**
 * Sets the data folder.
 * ! Must be called before anything reads a userData path.
 */
export function setUpPaths(): void {
  // * The app is called Fioca, but the chats stay in the same folder as before.
  const folder = process.env.LUME_DATI
    ? resolve(process.env.LUME_DATI)
    : join(app.getPath('appData'), app.isPackaged ? 'Lume' : 'Lume Sviluppo')
  mkdirSync(folder, { recursive: true })
  app.setPath('userData', folder)
}

/**
 * The server's port.
 *
 * @returns LUME_PORTA if valid, else 8788 for test copies and 8787 for the installed app
 */
export function serverPort(): number {
  const chosen = Number(process.env.LUME_PORTA)
  if (Number.isInteger(chosen) && chosen > 0 && chosen < 65536) return chosen
  return isTestCopy() ? 8788 : 8787
}

/**
 * The Documents folder. On Windows it may be elsewhere (OneDrive), so the system is asked.
 *
 * @returns its path
 */
function documentsFolder(): string {
  return process.platform === 'win32' ? app.getPath('documents') : join(app.getPath('home'), 'Documents')
}

/**
 * Where the project note files live.
 *
 * @returns a folder under Documents, or under the data folder for test copies
 */
export function notebooksFolder(): string {
  if (isTestCopy()) return join(app.getPath('userData'), 'quaderni')
  return join(documentsFolder(), 'llm-locale', 'quaderni')
}

/**
 * Where the Python used by web search usually is.
 *
 * @param platform - the operating system
 * @returns the default interpreter path
 */
export function defaultPython(platform = process.platform): string {
  if (platform === 'win32') {
    // Not in Documents: OneDrive would sync thousands of files.
    const localData = process.env.LOCALAPPDATA || app.getPath('userData')
    return join(localData, 'Fioca', 'python', 'Scripts', 'python.exe')
  }
  return join(app.getPath('home'), 'Documents', 'llm-locale', '.venv', 'bin', 'python')
}
