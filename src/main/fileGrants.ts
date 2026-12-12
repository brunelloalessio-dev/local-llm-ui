/**
 * The files and folders the person allowed in the window during this run. A proposal to change a
 * file may name only these: it is how the model's word «this file» turns into a real path.
 *
 * ! Filled only by the dialog of `inspectPaths` (the window): never by the model or by a request
 * from the network. Kept in memory, so after a restart a file must be allowed again.
 */
import { existsSync, statSync } from 'node:fs'
import { basename, isAbsolute, join, dirname } from 'node:path'
import { GRANTED_PATHS_MAX } from '../shared/limits'

const granted = new Map<string, 'file' | 'folder'>()

/**
 * Remembers a path the person allowed. The oldest are forgotten past `GRANTED_PATHS_MAX`.
 *
 * @param path - the real path
 * @param kind - a file, or a folder (its files, one level down, count too)
 */
export function grantPath(path: string, kind: 'file' | 'folder'): void {
  granted.delete(path)
  granted.set(path, kind)
  for (const old of granted.keys()) {
    if (granted.size <= GRANTED_PATHS_MAX) break
    granted.delete(old)
  }
}

/** Forgets everything; for the tests. */
export function forgetGrants(): void {
  granted.clear()
}

/**
 * Whether a path is a file that was allowed, or one directly inside a folder that was.
 *
 * @param path - an absolute path
 * @returns true if so
 */
function isGranted(path: string): boolean {
  if (granted.get(path) === 'file') return true
  return granted.get(dirname(path)) === 'folder' && existsSync(path) && statSync(path).isFile()
}

/**
 * Finds the file the model means among the ones allowed.
 *
 * @param name - what the model wrote: a file name as the attachment shows it, or a full path
 * @returns the path, or why it cannot be found
 */
export function resolveGranted(name: string): { path: string } | { errore: string } {
  if (isAbsolute(name)) return isGranted(name) ? { path: name } : { errore: `${name} non è tra i file consentiti` }
  const found = new Set<string>()
  for (const [path, kind] of granted) {
    if (kind === 'file' && basename(path) === name) found.add(path)
    if (kind === 'folder' && isGranted(join(path, name))) found.add(join(path, name))
  }
  if (found.size === 1) return { path: [...found][0] }
  return {
    errore: found.size
      ? `${name} si trova in più posti: scrivi il percorso completo`
      : `${name} non è tra i file che l’utente ha consentito: chiedi di nominarlo nel messaggio`
  }
}
