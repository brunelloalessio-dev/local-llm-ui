/**
 * «Save the work» in a Coding chat: the files changed in the repository, the ones that look like secrets
 * (kept out and marked), the commit message the model proposes, cleaned, and the whole command shown
 * before the yes. The commit itself is made by the click, through the window's IPC. Logic only.
 */
import { COMMIT_BODY_MAX, COMMIT_SUBJECT_MAX, WORK_SAVE_FILES_MAX } from './limits'
import { boundedText, oneLine } from './validate'

/** A changed file as `git status` says it. */
export type ChangedFile = { path: string; status: string }

/** What the card shows: the files that go in, the ones kept out because they look secret, and the message. */
export type WorkSave = { files: string[]; secrets: string[]; message: string }

/** Names of files that usually hold keys or passwords. */
const SECRET_NAMES =
  /(^|\/)(\.env(\..*)?|\.npmrc|\.pypirc|\.netrc|id_(rsa|dsa|ecdsa|ed25519)|credentials(\.json)?|secrets?(\.[\w-]+)?|.*\.(pem|key|p12|pfx|keystore|jks|asc|gpg))$/i

/**
 * Whether a path looks like it holds a secret: `.env`, keys, certificates, credentials.
 * `.env.example` and `.env.sample` are templates and are not secrets.
 *
 * @param path - a path inside the repository, with forward slashes
 * @returns true when the file must stay out of the commit
 * @example looksSecret('config/.env.local') // true
 */
export function looksSecret(path: string): boolean {
  if (/(^|\/)\.env\.(example|sample|template|dist)$/i.test(path)) return false
  return SECRET_NAMES.test(path)
}

/**
 * The changed files of `git status --porcelain=v1 -z`. A rename keeps its new path.
 *
 * @param raw - what git wrote, entries split by NUL
 * @returns the files, at most `WORK_SAVE_FILES_MAX`
 * @example changedFiles(' M src/a.ts\0?? b.txt\0') // [{ path: 'src/a.ts', status: 'M' }, { path: 'b.txt', status: '??' }]
 */
export function changedFiles(raw: string): ChangedFile[] {
  const parts = raw.split('\0')
  const out: ChangedFile[] = []
  for (let at = 0; at < parts.length && out.length < WORK_SAVE_FILES_MAX; at++) {
    const entry = parts[at]
    if (entry.length < 4) continue
    const status = entry.slice(0, 2).trim()
    out.push({ path: entry.slice(3), status })
    // A rename or a copy is followed by its old path, which is not a file to add.
    if (/[RC]/.test(entry.slice(0, 2))) at++
  }
  return out
}

/**
 * The commit message the model wrote, as git will take it: a first line, then at most a few lines of why.
 * Code fences, quotes and a leading «Commit:» are taken away.
 *
 * @param raw - what the model answered
 * @returns the message, or an empty text when there is nothing usable
 * @example cleanCommitMessage('```\nAdds the login page\n```') // 'Adds the login page'
 */
export function cleanCommitMessage(raw: unknown): string {
  const text = boundedText(raw, COMMIT_BODY_MAX * 2)
    .replace(/```[\w-]*\n?/g, '')
    .trim()
  const lines = text.split('\n').map((line) => line.trimEnd())
  const subject = oneLine(
    (lines.shift() ?? '').replace(/^(commit( message)?|messaggio)\s*:\s*/i, '').replace(/^["'«`]+|["'»`]+$/g, ''),
    COMMIT_SUBJECT_MAX
  )
  // A line with no letters ({} or ---) is not a message.
  if (!/\p{L}/u.test(subject)) return ''
  const body = lines.join('\n').trim().slice(0, COMMIT_BODY_MAX)
  return body ? `${subject}\n\n${body}` : subject
}

/**
 * A path or a message written for a shell, so the command on the card reads as what runs.
 *
 * @param text - one argument
 * @returns the argument in single quotes when it needs them
 */
const quoted = (text: string): string => (/^[\w./@:+-]+$/.test(text) ? text : `'${text.replace(/'/g, `'\\''`)}'`)

/**
 * The two commands the click runs, written whole for the card. Never a push, never a force.
 *
 * @param save - the files and the message
 * @returns the lines to show
 */
export function commitCommands(save: Pick<WorkSave, 'files' | 'message'>): string[] {
  const files = save.files.map(quoted).join(' ')
  return [
    `git --literal-pathspecs add -A -- ${files}`,
    `git --literal-pathspecs commit -m ${quoted(save.message)} -- ${files}`
  ]
}
