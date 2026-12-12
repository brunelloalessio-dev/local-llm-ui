// Every path of the Coding mode stays inside its repository: the model names files, never places.
import { lstatSync, realpathSync } from 'fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'path'

/**
 * Whether a path lies inside a folder, both already real (no links, no `..`).
 *
 * @param root - the folder
 * @param path - the path to check
 * @returns true for the folder itself or anything under it
 */
function within(root: string, path: string): boolean {
  const from = relative(root, path)
  return from === '' || (!from.startsWith('..') && !isAbsolute(from))
}

/**
 * The real form of a path that may not exist yet: the nearest folder that exists is resolved through
 * its links, and the rest is added as written.
 *
 * @param path - an absolute path
 * @returns the path with every existing part resolved, or null for a broken link
 */
function realOrPlanned(path: string): string | null {
  let existing = path
  const rest: string[] = []
  while (!present(existing)) {
    const parent = dirname(existing)
    if (parent === existing) break
    rest.unshift(basename(existing))
    existing = parent
  }
  try {
    return join(realpathSync.native(existing), ...rest)
  } catch {
    // ! A link whose target is missing: writing through it could land anywhere.
    return null
  }
}

/**
 * Whether something is at a path, a broken link included (`existsSync` says no for those).
 *
 * @param path - the path
 * @returns true if there is a file, a folder or a link
 */
function present(path: string): boolean {
  try {
    lstatSync(path)
    return true
  } catch {
    return false
  }
}

/**
 * Turns a path written by the model into a path inside the repository, or refuses it.
 * ! `..`, absolute paths elsewhere, and links that lead out are all refused, after resolving links.
 * ! For a write, any folder `.git` is refused too: a hook written there would run at the next git command.
 *
 * @param repo - the repository's folder
 * @param written - the path as the model wrote it, relative to the repository
 * @param forWrite - true when the file will be written, changed or deleted
 * @returns the absolute path and the one relative to the repository, or null when it is not allowed
 * @example insideRepo('/r', 'src/a.ts', false) // { full: '/r/src/a.ts', shown: 'src/a.ts' }
 * @example insideRepo('/r', '../x', false) // null
 */
export function insideRepo(repo: string, written: string, forWrite: boolean): { full: string; shown: string } | null {
  if (typeof written !== 'string' || written.includes('\0')) return null
  const root = realpathSync.native(repo)
  const asked = resolve(root, written.trim() || '.')
  if (!within(root, asked)) return null
  const real = realOrPlanned(asked)
  if (!real || !within(root, real)) return null
  const shown = relative(root, real).split(sep).join('/')
  // * Any `.git` along the way, in any case: macOS and Windows disks do not tell `.GIT` apart.
  if (forWrite && (shown === '' || shown.split('/').some((part) => part.toLowerCase() === '.git'))) return null
  return { full: real, shown: shown || '.' }
}
