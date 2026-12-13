// The optional automatic commit of a Coding chat: after a change the person said yes to, that one file
// is committed, and nothing else. ! Only the named path goes in, so work the person had not saved is never swept up.
import { git } from './git'

/** What the file did, for the message of the commit. */
const VERB: Record<string, string> = { write: 'writes', edit: 'edits', delete: 'removes' }

/**
 * Commits one file just changed.
 *
 * @param repoPath - the repository
 * @param shown - the path inside it, as the card showed it
 * @param change - what was done to the file
 * @returns true if a commit was made; false if git refused (a hook, nothing to commit, no identity)
 * @example await commitChange('/work/app', 'src/a.ts', 'edit') // commit «Fioca: edits src/a.ts»
 */
export async function commitChange(repoPath: string, shown: string, change: string): Promise<boolean> {
  // `--` keeps a path that starts with a dash from being read as an option; `--literal-pathspecs` keeps
  // a file named `:(glob)**` or `*` from matching more than itself.
  const added = await git(repoPath, ['--literal-pathspecs', 'add', '-A', '--', shown])
  if (!added.ok) return false
  const done = await git(repoPath, [
    '--literal-pathspecs',
    'commit',
    '-m',
    `Fioca: ${VERB[change] ?? 'changes'} ${shown}`,
    '--',
    shown
  ])
  return done.ok
}
