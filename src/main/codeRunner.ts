import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CODE_TIMEOUT_MS } from '../shared/limits'
import { cutOutput, type CodeResult } from '../shared/codeRun'

/** How much of each stream is read before the rest is thrown away: well above what is kept. */
const STREAM_BYTES_MAX = 64_000

/**
 * The rules of the Mac's sandbox: the script reads like any program but cannot use the network and
 * can write only in its own temporary folder.
 *
 * @param folder - the temporary folder, as the system names it (no symbolic links)
 * @returns the profile for `sandbox-exec`
 */
export function sandboxProfile(folder: string): string {
  const quoted = JSON.stringify(folder)
  return [
    '(version 1)',
    '(allow default)',
    '(deny network*)',
    '(deny file-write*)',
    `(allow file-write* (subpath ${quoted}) (literal "/dev/null") (literal "/dev/dtracehelper"))`
  ].join('\n')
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
    const full = sandboxed ? ['-p', sandboxProfile(folder), python, ...args] : args
    return await new Promise<CodeResult>((resolve) => {
      const child = spawn(command, full, {
        cwd: folder,
        env: {
          PATH: process.env.PATH ?? '',
          HOME: folder,
          TMPDIR: folder,
          LANG: 'en_US.UTF-8',
          PYTHONIOENCODING: 'utf-8',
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
