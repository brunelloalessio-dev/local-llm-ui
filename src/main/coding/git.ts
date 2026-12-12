// The git helper of the Coding mode. ! Always `spawn` with a list of arguments, never a line for a shell:
// a branch or a path written by the model or typed by someone cannot become a second command.
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { basename, dirname, join } from 'path'
import { validBranch, worktreeFolder } from '../../shared/coding'

/** What a git run gave back. */
export type GitResult = { ok: boolean; out: string; err: string }

/** How long a git command may take, and how much of its output is kept. */
const GIT_TIMEOUT_MS = 30_000
const GIT_OUTPUT_MAX = 400_000

/**
 * Runs git in a folder.
 *
 * @param cwd - the repository
 * @param args - the arguments, one per item
 * @returns whether it ended well, and what it wrote
 */
export function git(cwd: string, args: string[]): Promise<GitResult> {
  return new Promise((resolve) => {
    let out = ''
    let err = ''
    // * No pager, no prompt for a password, no colours: the output is read by the program.
    const child = spawn('git', ['-c', 'core.pager=cat', '-c', 'color.ui=false', ...args], {
      cwd,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
      windowsHide: true
    })
    const timer = setTimeout(() => child.kill(), GIT_TIMEOUT_MS)
    child.stdout.on('data', (chunk: Buffer) => {
      if (out.length < GIT_OUTPUT_MAX) out += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk: Buffer) => {
      if (err.length < 20_000) err += chunk.toString('utf8')
    })
    child.on('error', (error) => {
      clearTimeout(timer)
      resolve({ ok: false, out, err: error.message })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ ok: code === 0, out: out.slice(0, GIT_OUTPUT_MAX), err: err.trim() })
    })
  })
}

/**
 * The top folder of the repository that holds a folder.
 *
 * @param folder - any folder
 * @returns its top level, or null if it is not inside a git repository
 */
export async function topLevel(folder: string): Promise<string | null> {
  const result = await git(folder, ['rev-parse', '--show-toplevel'])
  return result.ok ? result.out.trim() || null : null
}

/** Where a repository stands: its branch, the files changed, the local branches. */
export type GitStatus = { branch: string; changes: number; branches: string[] }

/**
 * Reads the branch and the files changed of a repository.
 *
 * @param repo - its folder
 * @returns the state, or null if the folder is gone or is not a repository
 */
export async function status(repo: string): Promise<GitStatus | null> {
  if (!existsSync(repo)) return null
  const [state, list] = await Promise.all([
    git(repo, ['status', '--porcelain=v1', '--branch', '--untracked-files=normal']),
    git(repo, ['branch', '--format=%(refname:short)'])
  ])
  if (!state.ok) return null
  const lines = state.out.split('\n').filter(Boolean)
  const head = lines[0]?.startsWith('## ') ? lines.shift()!.slice(3) : ''
  // `## main...origin/main [ahead 1]`, or `## No commits yet on main`, or `## HEAD (no branch)`.
  const branch = head
    .replace(/^No commits yet on /, '')
    .split('...')[0]
    .split(' ')[0]
  const branches = list.ok
    ? list.out
        .split('\n')
        .map((name) => name.trim())
        .filter(Boolean)
        .sort()
    : []
  return { branch, changes: lines.length, branches }
}

/**
 * Moves to another branch, only with nothing changed: a switch must never carry or lose work.
 *
 * @param repo - the repository
 * @param branch - an existing local branch
 * @returns done, or why not (in git's words, or `dirty`)
 */
export async function checkout(repo: string, branch: string): Promise<{ ok: true } | { ok: false; why: string }> {
  if (!validBranch(branch)) return { ok: false, why: 'name' }
  const now = await status(repo)
  if (!now) return { ok: false, why: 'missing' }
  if (now.changes > 0) return { ok: false, why: 'dirty' }
  if (!now.branches.includes(branch)) return { ok: false, why: 'unknown' }
  // * The name is checked above: it cannot start with `-` and be read as an option.
  const result = await git(repo, ['switch', branch])
  return result.ok ? { ok: true } : { ok: false, why: result.err }
}

/**
 * Makes a new branch from the current one and moves to it.
 *
 * @param repo - the repository
 * @param branch - the new name
 * @returns done, or why not
 */
export async function newBranch(repo: string, branch: string): Promise<{ ok: true } | { ok: false; why: string }> {
  if (!validBranch(branch)) return { ok: false, why: 'name' }
  const result = await git(repo, ['switch', '-c', branch])
  return result.ok ? { ok: true } : { ok: false, why: result.err }
}

/**
 * Makes a worktree next to the repository, on a new branch made from another one.
 *
 * @param repo - the repository
 * @param from - the branch to start from
 * @param branch - the new branch
 * @returns the new folder, or why not
 */
export async function addWorktree(
  repo: string,
  from: string,
  branch: string
): Promise<{ ok: true; path: string } | { ok: false; why: string }> {
  if (!validBranch(from) || !validBranch(branch)) return { ok: false, why: 'name' }
  const path = join(dirname(repo), worktreeFolder(basename(repo), branch))
  if (existsSync(path)) return { ok: false, why: 'exists' }
  const result = await git(repo, ['worktree', 'add', '-b', branch, '--', path, from])
  return result.ok ? { ok: true, path } : { ok: false, why: result.err }
}

/**
 * Takes a worktree away, only with nothing changed in it. The branch stays.
 *
 * @param repo - the repository it was made from
 * @param path - the worktree's folder
 * @returns done, or why not
 */
export async function removeWorktree(repo: string, path: string): Promise<{ ok: true } | { ok: false; why: string }> {
  const now = await status(path)
  if (now && now.changes > 0) return { ok: false, why: 'dirty' }
  // ! Without --force: git itself refuses a worktree with changes or untracked files.
  const result = await git(repo, ['worktree', 'remove', '--', path])
  return result.ok ? { ok: true } : { ok: false, why: result.err }
}
