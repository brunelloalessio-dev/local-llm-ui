import { execFile, spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { CODE_TIMEOUT_MS } from '../shared/limits'
import { cutOutput, type CodeResult } from '../shared/codeRun'

/** How much of each stream is read before the rest is thrown away: well above what is kept. */
const STREAM_BYTES_MAX = 64_000

/**
 * What a script may read, besides its own folder and its interpreter: the system, the libraries installed
 * for everyone, the applications (Xcode holds a Python) and Homebrew. Everything else is closed, the home folder and the other temporary files included.
 */
const SYSTEM_FOLDERS = [
  '/System',
  '/usr',
  '/bin',
  '/sbin',
  '/opt',
  '/Library',
  '/Applications',
  '/private/etc',
  '/private/var/db',
  '/dev'
]

/** Kept closed inside the folders above: keys and settings shared by every account of the computer. */
const CLOSED_SYSTEM_FOLDERS = ['/Library/Keychains', '/Library/Application Support', '/Library/Preferences']

/**
 * The rules of the Mac's sandbox: the script cannot use the network, can write only in its own temporary
 * folder, can read only that, the system and its Python, and cannot start `open` or `osascript`.
 *
 * @param folder - the temporary folder, as the system names it (no symbolic links)
 * @param readable - folders the script also needs: the Python's own
 * @returns the profile for `sandbox-exec`
 */
export function sandboxProfile(folder: string, readable: string[] = []): string {
  const quoted = JSON.stringify(folder)
  /** The rule form of a list of folders. */
  const under = (paths: string[]) => paths.map((path) => `(subpath ${JSON.stringify(path)})`).join(' ')
  return [
    '(version 1)',
    '(allow default)',
    '(deny network*)',
    '(deny file-write*)',
    `(allow file-write* (subpath ${quoted}) (literal "/dev/null") (literal "/dev/dtracehelper"))`,
    // ! Without these two a script could ask macOS to open a link or run an AppleScript for it.
    '(deny process-exec (literal "/usr/bin/open") (literal "/usr/bin/osascript"))',
    '(deny mach-lookup (global-name "com.apple.coreservices.launchservicesd"))',
    '(deny file-read*)',
    // Later rules win. Names and sizes stay visible: without them a path cannot even be followed.
    '(allow file-read-metadata)',
    `(allow file-read* (literal "/") ${under(SYSTEM_FOLDERS)})`,
    `(deny file-read* ${under(CLOSED_SYSTEM_FOLDERS)})`,
    `(allow file-read* ${under([folder, ...readable])})`
  ].join('\n')
}

/** The folders of the person's own things: never opened to a script, whatever the interpreter's path says. */
const PERSONAL = ['Documents', 'Desktop', 'Downloads', 'Pictures', 'Movies', 'Music', 'Library', '.ssh']

/**
 * Whether a folder may be opened to a script so that its interpreter can start.
 *
 * ! Never the home or anything above it, and never a personal folder whole. A folder straight under the
 * home is opened only if it is a Python installation (`~/venv`, `~/miniconda3`, `~/.pyenv`).
 * Only the Mac has the sandbox, so the paths are Mac paths, wherever this runs.
 *
 * @param path - the folder
 * @param home - the home folder
 * @param isPython - whether it holds a Python environment
 * @returns true if it can be read
 * @example mayOpen('/Users/a', '/Users/a', () => true) // false: it would open everything
 */
export function mayOpen(path: string, home: string, isPython: (path: string) => boolean): boolean {
  if (path === home || home.startsWith(path.endsWith('/') ? path : `${path}/`)) return false
  if (!path.startsWith(`${home}/`)) return true
  const inside = path.slice(home.length + 1)
  return inside.includes('/') || (!PERSONAL.includes(inside) && isPython(path))
}

/** Whether a folder is a Python environment or installation. */
const holdsPython = (path: string) =>
  ['pyvenv.cfg', 'conda-meta', 'versions'].some((mark) => existsSync(join(path, mark)))

/**
 * The program behind the path of the Settings. `/usr/bin/python3` only forwards to the Python of
 * Xcode, and needs to read and write things the sandbox keeps closed.
 *
 * ! Runs outside the sandbox, and only our own line: never the script.
 *
 * @param python - path of the interpreter
 * @returns the real interpreter, or the path given if it does not say
 */
function realInterpreter(python: string): Promise<string> {
  // -S: without it a virtual environment would run its start-up files here, outside the sandbox.
  const ask = ['-I', '-S', '-B', '-c', 'import sys; print(sys.executable)']
  return new Promise((resolve) => {
    execFile(python, ask, { timeout: CODE_TIMEOUT_MS }, (error, stdout) => {
      const path = String(stdout).trim()
      resolve(!error && path && existsSync(path) ? path : python)
    })
  })
}

/**
 * The folders the interpreter lives in, so the rules above do not shut it out: a virtual environment
 * in Documents is the usual case. Both the path given and the real one it points to.
 *
 * @param python - path of the interpreter
 * @returns the environment's folder and the folder the real program is in
 */
async function interpreterFolders(python: string): Promise<string[]> {
  const real = await realpath(python).catch(() => python)
  const home = homedir()
  const folders = [dirname(dirname(python)), dirname(dirname(real))]
  return [...new Set(folders)].filter((path) => mayOpen(path, home, holdsPython))
}

let busy = false

/**
 * Runs a script with the Python of the Settings, once, in a temporary folder that is removed after.
 *
 * ! On the Mac the script is closed in `sandbox-exec` (no network, no writing outside the folder).
 * On Windows there is nothing like it: only the folder, the time limit and the click that asked.
 * Either way it stops after `CODE_TIMEOUT_MS`.
 *
 * @param python - path of the interpreter
 * @param code - the script
 * @returns what came out, or `busy` / `no-python` if it could not start
 */
export async function runCode(python: string, code: string): Promise<CodeResult | 'busy' | 'no-python' | 'no-sandbox'> {
  if (!python || !existsSync(python)) return 'no-python'
  if (busy) return 'busy'
  busy = true
  const started = Date.now()
  let folder = ''
  try {
    folder = await realpath(await mkdtemp(join(tmpdir(), 'fioca-code-')))
    await writeFile(join(folder, 'main.py'), code, 'utf8')
    // -I: no user site, no environment variables of Python; -B: no files with compiled code.
    const args = ['-I', '-B', 'main.py']
    const sandboxed = process.platform === 'darwin'
    // ! On the Mac the card promises no network and no writing: without the sandbox nothing runs.
    if (sandboxed && !existsSync('/usr/bin/sandbox-exec')) return 'no-sandbox'
    const command = sandboxed ? '/usr/bin/sandbox-exec' : python
    let full = args
    if (sandboxed) {
      const real = await realInterpreter(python)
      full = ['-p', sandboxProfile(folder, await interpreterFolders(real)), real, ...args]
    }
    return await new Promise<CodeResult>((resolve) => {
      const child = spawn(command, full, {
        cwd: folder,
        env: {
          PATH: process.env.PATH ?? '',
          HOME: folder,
          TMPDIR: folder,
          LANG: 'en_US.UTF-8',
          PYTHONIOENCODING: 'utf-8',
          // The system's `python3` is a stub that wants to cache where the real one is, outside the folder.
          xcrun_nocache: '1',
          ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot ?? '' } : {})
        },
        windowsHide: true,
        // Its own process group, so the time limit can stop the children it started too.
        detached: process.platform !== 'win32',
        stdio: ['ignore', 'pipe', 'pipe']
      })
      let out = ''
      let err = ''
      let timedOut = false
      child.stdout.on('data', (chunk: Buffer) => {
        if (out.length < STREAM_BYTES_MAX) out += chunk.toString('utf8')
      })
      child.stderr.on('data', (chunk: Buffer) => {
        if (err.length < STREAM_BYTES_MAX) err += chunk.toString('utf8')
      })
      let done = false
      const timer = setTimeout(() => {
        timedOut = true
        killTree(child.pid)
        // A child that outlived it may hold the pipes open: do not wait for them.
        setTimeout(() => finish(null), 500)
      }, CODE_TIMEOUT_MS)
      /** Ends the run once, with the exit code of the program (null when it was stopped). */
      const finish = (exitCode: number | null) => {
        if (done) return
        done = true
        clearTimeout(timer)
        child.stdout.destroy()
        child.stderr.destroy()
        resolve({
          output: cutOutput(out.trimEnd()),
          error: cutOutput(err.trimEnd()),
          exitCode: timedOut ? null : exitCode,
          timedOut,
          ms: Date.now() - started
        })
      }
      child.on('error', (error) => {
        err += String(error.message)
        finish(null)
      })
      child.on('close', (exitCode) => finish(exitCode))
      child.on('exit', (exitCode) => setTimeout(() => finish(exitCode), 500))
    })
  } finally {
    busy = false
    if (folder) await rm(folder, { recursive: true, force: true })
  }
}

/**
 * Stops a program and everything it started.
 *
 * @param pid - the program's process number
 */
function killTree(pid: number | undefined): void {
  if (!pid) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true })
  else
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      // Already gone.
    }
}
