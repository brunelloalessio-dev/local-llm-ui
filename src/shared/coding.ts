// The Coding mode: repositories, the cards that ask before writing or running, and the rules on commands.
// Pure logic, used by the computer and the screens. Names saved or sent over the network are English.

/** A repository added from the computer's window. A worktree is a repository of its own, under its parent. */
export type Repo = {
  id: string
  /** The folder, as git gives its top level. ! Never sent to another device. */
  path: string
  name: string
  /** The repository this worktree was made from. */
  worktreeOf?: string
  /** What every coding chat on it should know (style, rules), written by the person. */
  notes?: string
  /** The command run after an approved change to check it (typecheck, lint), with its own yes. */
  check?: string
}

/** The settings of a repository, edited only from the computer's window. */
export type RepoSettings = { notes: string; check: string }

/** A repository as the screens see it: no full path, and where it stands now. */
export type RepoView = {
  id: string
  name: string
  worktreeOf?: string
  /** The branch checked out, or empty when the folder is gone or not a repository any more. */
  branch: string
  /** Files changed and not committed. */
  changes: number
  /** The other local branches, current one included, sorted. */
  branches: string[]
  /** The folder cannot be read now (moved, deleted, disk not plugged in). */
  missing?: boolean
}

/** How much a coding chat may do without asking: every time, once per kind of step and session, or alone. */
export type CodingLevel = 'ask' | 'session' | 'chat'

/** What a card asks to do. */
export type CodingStepKind = 'write' | 'edit' | 'delete' | 'command' | 'checkout' | 'branch' | 'worktree'

/** The card an answer of a coding chat stops on before writing or running. */
export type CodingAsk = {
  /** One per question: a tap can only answer the card it was shown on. */
  id: string
  kind: CodingStepKind
  /** The file, relative to the repository. */
  path?: string
  /** For a change to a file: what goes and what comes, as `-` and `+` lines. */
  diff?: string
  /** For a command: the whole line, as it will run. */
  command?: string
  /** Where it happens: the repository's name, or name/subfolder. */
  where: string
  /** A command that can destroy work: it always asks, even when the chat may act alone. */
  dangerous?: boolean
}

/** The answers on the card. `remember` never comes from another device. */
export type CodingChoice = 'once' | 'remember' | 'no'

/** One step done in a coding chat, for its record of actions. */
export type CodingAction = {
  id: string
  at: number
  kind: CodingStepKind
  /** The file or the command. */
  target: string
  /** Who said yes: the computer's window, another device, or nobody because the chat may act alone. */
  by: 'computer' | 'phone' | 'alone'
  ok: boolean
  /** Name of the copy of the file before the change, in the backups folder: it can be put back. */
  backup?: string
  /** The content hash after the change: undo works only while the file is still as it was left. */
  after?: string
  undone?: boolean
}

/** The levels, in the order of the switch. */
export const CODING_LEVELS: CodingLevel[] = ['ask', 'session', 'chat']

/**
 * A level read from outside.
 *
 * @param value - anything
 * @returns a known level, `ask` otherwise
 */
export const codingLevel = (value: unknown): CodingLevel => (value === 'session' || value === 'chat' ? value : 'ask')

/** Commands that can destroy work or reach far: always a card, never remembered. */
const DANGEROUS: RegExp[] = [
  /\brm\s+(.*\s)?-[a-zA-Z]*[rRf]/,
  /\brm\s+(.*\s)?--(recursive|force)\b/,
  /\bgit\s+push\b/,
  /\bgit\s+reset\s+--hard\b/,
  /\bgit\s+clean\b/,
  /\bgit\s+checkout\s+(--\s+)?\.(\s|$)/,
  /\bgit\s+checkout\s+(-f|--force|--)(\s|$)/,
  /\bgit\s+switch\s+(-f|--force|--discard-changes)\b/,
  /\bgit\s+stash\s+(drop|clear)\b/,
  /\bgit\s+restore\b/,
  /\bgit\s+branch\s+-D\b/,
  /\bgit\s+rebase\b/,
  /\bgit\s+filter-(branch|repo)\b/,
  /\bsudo\b/,
  /\b(curl|wget)\b[^|]*\|\s*(ba|z|da)?sh\b/,
  /\|\s*(ba|z|da)?sh\b/,
  /\bmkfs\b/,
  /\bdd\s+if=/,
  /\bchmod\s+-R\b/,
  /\bchown\s+-R\b/,
  />\s*\/dev\/(sd|disk|nvme)/,
  /\b(del|rd|rmdir)\s+\/s\b/i,
  /\bformat\s+[a-z]:/i,
  /\bRemove-Item\b.*-Recurse/i
]

/**
 * Whether a command can destroy work or send it away: deleting folders, rewriting history, pushing,
 * running as administrator, piping a download into a shell.
 *
 * @param command - the whole line
 * @returns true when it must always ask, even with a remembered yes or a chat that acts alone
 * @example dangerousCommand('git push --force') // true
 * @example dangerousCommand('npm test') // false
 */
export function dangerousCommand(command: string): boolean {
  // Global options of git (`git -C . push`, `git --no-pager reset`) must not hide the subcommand.
  const line = command.replace(/\s+/g, ' ').replace(/\bgit (?:(?:-[cC] \S+|--[\w-]+(?:=\S+)?) )+/g, 'git ')
  return DANGEROUS.some((rule) => rule.test(line))
}

/**
 * A branch name git accepts and that cannot be taken for an option.
 *
 * @param name - the name typed
 * @returns true if it can be used
 * @example validBranch('fix/menu') // true
 * @example validBranch('-f') // false
 */
export function validBranch(name: string): boolean {
  if (!name || name.length > 120 || name.startsWith('-') || name.startsWith('/') || name.endsWith('/')) return false
  if (name.endsWith('.lock') || name.endsWith('.') || name.includes('..') || name.includes('@{')) return false
  return /^[\w./-]+$/.test(name) && !name.split('/').some((part) => !part || part.startsWith('.'))
}

/**
 * The folder name of a new worktree: next to the repository, its name and the branch.
 *
 * @param repoName - the name of the repository's folder
 * @param branch - the new branch
 * @returns the folder name only, to put next to the repository
 * @example worktreeFolder('fioca', 'fix/menu') // 'fioca-fix-menu'
 */
export function worktreeFolder(repoName: string, branch: string): string {
  return `${repoName}-${branch.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '')}`
}

/**
 * A compact diff of a change, to show on the card: the old lines with `-`, the new ones with `+`.
 *
 * @param before - the text that goes, empty for a new file
 * @param after - the text that comes, empty for a deleted file
 * @param max - the most lines of each side to show
 * @returns the lines, with a note when some are left out
 */
export function compactDiff(before: string, after: string, max = 40): string {
  const side = (text: string, mark: string) => {
    if (!text) return []
    const lines = text.split('\n')
    const shown = lines.slice(0, max).map((line) => `${mark} ${line}`)
    return lines.length > max ? [...shown, `${mark} … (+${lines.length - max})`] : shown
  }
  return [...side(before, '-'), ...side(after, '+')].join('\n')
}

/**
 * The key a remembered yes is kept under in a chat: a command line as it is, or every write to a file.
 *
 * @param kind - what the step does
 * @param target - the command, or the file
 * @returns the key
 */
export function grantKey(kind: CodingStepKind, target: string): string {
  return kind === 'command' ? `command:${target.trim().replace(/\s+/g, ' ')}` : `file:${target}`
}

/** The names of the Coding functions, as the model calls them. */
export const CODING_TOOL_LIST: readonly string[] = [
  'leggi_albero',
  'leggi_file',
  'cerca_codice',
  'git_leggi',
  'scrivi_file',
  'modifica_file',
  'cancella_file',
  'esegui_comando'
]

/**
 * Whether a function name is one of the Coding ones.
 *
 * @param name - the `tool_name` of a message
 * @returns true for a Coding function
 */
export const isCodingName = (name: string | undefined): boolean => name !== undefined && CODING_TOOL_LIST.includes(name)
