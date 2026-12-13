// The repositories of the Coding mode, in `coding.json` next to the chats: outside the settings, the copies
// and the network, like `mcp.json`. Only the computer's window adds one, by picking a folder.
import { randomUUID } from 'crypto'
import { app } from 'electron'
import { readFileSync, renameSync, writeFileSync } from 'fs'
import { basename, join } from 'path'
import type { Repo, RepoView } from '../../shared/coding'
import { CODING_REPOS_MAX, REPO_CHECK_MAX, REPO_NOTES_MAX } from '../../shared/limits'
import { boundedText, cutText, isObject, oneLine } from '../../shared/validate'
import { status, topLevel } from './git'

/** The list in memory, read once. */
let repos: Repo[] | null = null

/** @returns the file next to the chats; a test copy has its own folder */
const file = (): string => join(app.getPath('userData'), 'coding.json')

/**
 * The repositories, read from disk the first time.
 *
 * @returns the list; empty if the file is missing or unreadable
 */
export function listRepos(): Repo[] {
  if (repos) return repos
  repos = []
  try {
    const saved: unknown = JSON.parse(readFileSync(file(), 'utf8'))
    const rows = isObject(saved) && Array.isArray(saved.repos) ? saved.repos : []
    for (const row of rows.slice(0, CODING_REPOS_MAX)) {
      if (!isObject(row)) continue
      const id = boundedText(row.id, 80)
      const path = boundedText(row.path, 4000)
      const name = boundedText(row.name, 200)
      const notes = cutText(row.notes, REPO_NOTES_MAX).trim()
      const check = oneLine(row.check, REPO_CHECK_MAX)
      if (id && path && name)
        repos.push({
          id,
          path,
          name,
          ...(typeof row.worktreeOf === 'string' ? { worktreeOf: row.worktreeOf } : {}),
          ...(notes ? { notes } : {}),
          ...(check ? { check } : {})
        })
    }
  } catch {
    /* no file yet */
  }
  return repos
}

/** Writes the list through a temporary file. */
function save(): void {
  writeFileSync(`${file()}.tmp`, JSON.stringify({ repos: listRepos() }, null, 2), { encoding: 'utf8', mode: 0o600 })
  renameSync(`${file()}.tmp`, file())
}

/**
 * One repository by id.
 *
 * @param id - its id
 * @returns it, or undefined
 */
export const findRepo = (id: unknown): Repo | undefined => listRepos().find((repo) => repo.id === id)

/**
 * Adds a folder: its git top level, if it is a repository. The same folder twice is the same entry.
 *
 * @param folder - the folder picked in the dialog
 * @param worktreeOf - the parent, when the folder is a worktree made here
 * @returns the entry, or null if the folder is not inside a git repository or the list is full
 */
export async function addRepo(folder: string, worktreeOf?: string): Promise<Repo | null> {
  const top = await topLevel(folder)
  if (!top) return null
  const known = listRepos().find((repo) => repo.path === top)
  if (known) return known
  if (listRepos().length >= CODING_REPOS_MAX) return null
  const repo: Repo = { id: randomUUID(), path: top, name: basename(top), ...(worktreeOf ? { worktreeOf } : {}) }
  listRepos().push(repo)
  save()
  return repo
}

/**
 * Takes a repository out of the list (and its worktrees with it). Nothing on disk is touched.
 *
 * @param id - its id
 */
export function forgetRepo(id: string): void {
  repos = listRepos().filter((repo) => repo.id !== id && repo.worktreeOf !== id)
  save()
}

/**
 * The repositories as the screens see them, with branch and changes read now.
 * ! The full path is never in it: the phone sees names only.
 *
 * @returns one view per repository, worktrees after their parent
 */
export async function repoViews(): Promise<RepoView[]> {
  return Promise.all(
    listRepos().map(async (repo) => {
      const now = await status(repo.path)
      return {
        id: repo.id,
        name: repo.name,
        ...(repo.worktreeOf ? { worktreeOf: repo.worktreeOf } : {}),
        branch: now?.branch ?? '',
        changes: now?.changes ?? 0,
        branches: now?.branches ?? [],
        ...(now ? {} : { missing: true })
      }
    })
  )
}

/** Forgets the list in memory, for the tests that change data folder. */
export function resetRepos(): void {
  repos = null
}

/**
 * Changes the notes and the check command of a repository. Empty takes them away.
 *
 * @param id - its id
 * @param settings - the new notes and command, already as typed
 * @returns false when the repository is not in the list
 */
export function setRepoSettings(id: string, settings: { notes: unknown; check: unknown }): boolean {
  const repo = findRepo(id)
  if (!repo) return false
  const notes = cutText(settings.notes, REPO_NOTES_MAX).trim()
  const check = oneLine(settings.check, REPO_CHECK_MAX)
  if (notes) repo.notes = notes
  else delete repo.notes
  if (check) repo.check = check
  else delete repo.check
  save()
  return true
}

/**
 * The notes a coding chat reads: those of the repository, or for a worktree those of the repository it
 * was made from.
 *
 * @param repo - the repository or worktree
 * @returns the notes, empty for none
 */
export const repoNotes = (repo: Repo): string =>
  repo.notes ?? (repo.worktreeOf ? (findRepo(repo.worktreeOf)?.notes ?? '') : '')

/**
 * Adds, changes or removes lines of the notes of a repository, as a kept memory card asks.
 *
 * @param id - the repository (a worktree writes into the one it was made from)
 * @param change - the result of applying the card to the notes as they are
 * @returns false when the repository is not in the list
 */
export function changeRepoNotes(id: string, change: (notes: string) => string): boolean {
  const own = findRepo(id)
  const repo = own?.worktreeOf && !own.notes ? findRepo(own.worktreeOf) : own
  if (!repo) return false
  return setRepoSettings(repo.id, { notes: change(repo.notes ?? ''), check: repo.check ?? '' })
}

/**
 * The check command a change runs after: the repository's, or for a worktree the one it was made from.
 *
 * @param repo - the repository or worktree
 * @returns the command, empty for none
 */
export const repoCheck = (repo: Repo): string =>
  repo.check ?? (repo.worktreeOf ? (findRepo(repo.worktreeOf)?.check ?? '') : '')
