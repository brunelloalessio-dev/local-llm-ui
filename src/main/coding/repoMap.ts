// Builds the repository map for `mappa_repo` and keeps it per repository until git says something changed.
import { createHash } from 'crypto'
import { lstatSync, statSync } from 'fs'
import { readFile } from 'fs/promises'
import { join } from 'path'
import {
  REPO_MAP_CACHE_MAX,
  REPO_MAP_CHARS,
  REPO_MAP_FILE_BYTES_MAX,
  REPO_MAP_FILES_MAX,
  REPO_MAP_TOTAL_BYTES_MAX
} from '../../shared/limits'
import { identifiersOf, rankSymbols, renderMap, symbolsOf, type RankedSymbol } from '../../shared/repoMap'
import { git } from './git'

/** The source files the map reads. */
const SOURCE = /\.(?:[cm]?[jt]sx?|py)$/i
/** Files that are built, not written: they would crowd out the real code. */
const BUILT =
  /(?:^|\/)(?:node_modules|dist|build|out|vendor|coverage|\.venv|venv|__pycache__)\/|\.min\.[cm]?js$|\.d\.ts$/

/** The ranked declarations of each repository, with the state of git they were read at. */
const kept = new Map<string, { state: string; ranked: RankedSymbol[] }>()

/**
 * What git says about a repository now: the commit, the changed files and, for those, size and time,
 * so a file edited again (still «modified») also counts as a change.
 *
 * @param repo - the repository's folder
 * @returns a short fingerprint, or null if git cannot tell
 */
async function gitState(repo: string): Promise<string | null> {
  const [head, status] = await Promise.all([
    git(repo, ['rev-parse', '--verify', '-q', 'HEAD']),
    git(repo, ['status', '--porcelain', '-uall'])
  ])
  if (!status.ok) return null
  const hash = createHash('sha256')
    .update(head.ok ? head.out : '')
    .update(status.out)
  for (const row of status.out.split('\n').filter(Boolean)) {
    const path = row.slice(3).split(' -> ').pop() ?? ''
    try {
      const info = statSync(join(repo, path))
      hash.update(`${path}:${info.size}:${info.mtimeMs}`)
    } catch {
      hash.update(`${path}:gone`)
    }
  }
  return hash.digest('hex')
}

/**
 * Reads the source files of a repository and ranks their declarations.
 *
 * @param repo - the repository's folder
 * @returns the declarations, most used first; empty if git cannot list the files
 */
async function readRepo(repo: string): Promise<RankedSymbol[]> {
  const listed = await git(repo, ['ls-files', '--cached', '--others', '--exclude-standard'])
  if (!listed.ok) return []
  const files = [...new Set(listed.out.split('\n'))]
    .filter((file) => SOURCE.test(file) && !BUILT.test(file))
    .slice(0, REPO_MAP_FILES_MAX)
  const symbols = []
  const names = new Map<string, Set<string>>()
  let total = 0
  for (const file of files) {
    try {
      // ! A link is never followed: it could point outside the repository.
      const full = join(repo, file)
      const info = lstatSync(full)
      if (!info.isFile() || info.size > REPO_MAP_FILE_BYTES_MAX) continue
      if ((total += info.size) > REPO_MAP_TOTAL_BYTES_MAX) break
      // Read without blocking: the same process serves the phone and the other replies.
      const text = await readFile(full, 'utf8')
      symbols.push(...symbolsOf(file, text))
      names.set(file, identifiersOf(text))
    } catch {
      /* gone meanwhile: left out */
    }
  }
  return rankSymbols(symbols, names)
}

/**
 * The map of a repository, read again only when git shows a change since the last time.
 *
 * @param repo - the repository's folder
 * @param under - only files inside this folder, relative; empty for all
 * @returns the map, cut to its budget
 */
export async function repoMap(repo: string, under = ''): Promise<string> {
  const state = await gitState(repo)
  let entry = state ? kept.get(repo) : undefined
  if (!entry || entry.state !== state) {
    entry = { state: state ?? '', ranked: await readRepo(repo) }
    kept.delete(repo)
    if (state) kept.set(repo, entry)
    // The oldest repository read goes first.
    while (kept.size > REPO_MAP_CACHE_MAX) kept.delete(kept.keys().next().value as string)
  }
  return renderMap(entry.ranked, REPO_MAP_CHARS, under)
}
