// A command of the Coding mode, run in the repository after a yes. No sandbox here, by choice: real
// tests and builds need git, npm and the network. That is why every command is shown whole before it runs.
import { spawn } from 'child_process'
import { CODING_COMMAND_MS, CODING_OUTPUT_MAX } from '../../shared/limits'

/** How a command ended: its exit code (null if stopped), and what it wrote, both streams together. */
export type CommandResult = { code: number | null; output: string; timedOut: boolean }

/**
 * Runs one command line in a folder, through the system's shell.
 *
 * @param cwd - the repository
 * @param line - the command, exactly as shown on the card
 * @param signal - Stop ends it
 * @param timeoutMs - how long it may run
 * @returns the exit code and the output, cut at the limit keeping the end (where errors usually are)
 */
export function runCommand(
  cwd: string,
  line: string,
  signal: AbortSignal,
  timeoutMs = CODING_COMMAND_MS
): Promise<CommandResult> {
  return new Promise((resolve) => {
    const windows = process.platform === 'win32'
    const shell = windows ? process.env.ComSpec || 'cmd.exe' : process.env.SHELL || '/bin/sh'
    const args = windows ? ['/d', '/s', '/c', line] : ['-c', line]
    let output = ''
    let timedOut = false
    const child = spawn(shell, args, {
      cwd,
      // ! No terminal to answer a password or a question: a command that asks would wait forever.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', CI: '1', FORCE_COLOR: '0', NO_COLOR: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      detached: !windows
    })
    let killer: NodeJS.Timeout | undefined
    /** Stops the command and what it started; what ignores the polite stop is killed a few seconds later. */
    const stop = () => {
      try {
        if (windows && child.pid) {
          // ! `child.kill()` would leave the programs the shell started: taskkill takes the whole tree.
          spawn('taskkill', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore', windowsHide: true })
        } else if (child.pid) {
          const pid = child.pid
          process.kill(-pid, 'SIGTERM')
          killer = setTimeout(() => {
            try {
              process.kill(-pid, 'SIGKILL')
            } catch {
              /* already gone */
            }
          }, 3000)
        } else child.kill()
      } catch {
        /* already ended */
      }
    }
    const timer = setTimeout(() => {
      timedOut = true
      stop()
    }, timeoutMs)
    signal.addEventListener('abort', stop, { once: true })
    /** Keeps the end of the output: the last lines say how it went. */
    const keep = (chunk: Buffer) => {
      output += chunk.toString('utf8')
      if (output.length > CODING_OUTPUT_MAX * 2) output = output.slice(-CODING_OUTPUT_MAX)
    }
    child.stdout.on('data', keep)
    child.stderr.on('data', keep)
    child.on('error', (error) => {
      clearTimeout(timer)
      clearTimeout(killer)
      resolve({ code: null, output: error.message, timedOut })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      clearTimeout(killer)
      signal.removeEventListener('abort', stop)
      const cut = output.length > CODING_OUTPUT_MAX ? `…\n${output.slice(-CODING_OUTPUT_MAX)}` : output
      resolve({ code, output: cut, timedOut })
    })
  })
}
