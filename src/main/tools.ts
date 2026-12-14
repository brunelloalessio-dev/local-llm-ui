import { app } from 'electron'
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { join } from 'path'
import { LIMITS } from '../shared/types'
import { PAGE_FOCUS_MAX as FOCUS_MAX } from '../shared/limits'
import { oneLine } from '../shared/validate'
import { computerLanguage, computerTexts } from './language'

/** What search_tools.py returns: results, page content or an error. */
export type ToolPayload = {
  query?: string
  url?: string
  max_results?: number
  timelimit?: string
  error?: string
  results?: { title?: string; url?: string; snippet?: string; date?: string; source?: string }[]
  content?: string
  title?: string
  nota?: string
  truncated?: boolean
}

/**
 * Where search_tools.py is.
 *
 * @returns its path, packaged or from the sources
 */
function scriptPath(): string {
  if (app.isPackaged) return join(process.resourcesPath, 'python', 'search_tools.py')
  return join(app.getAppPath(), 'python', 'search_tools.py')
}

/**
 * Reads the script's JSON reply, tolerating extra lines printed before it.
 *
 * @param stdout - the whole output
 * @returns the last JSON object
 * @throws if there is none
 */
function parseStdout(stdout: string): ToolPayload {
  const trimmed = stdout.trim()
  if (!trimmed) throw new Error(computerTexts().errors.pythonSilent)
  try {
    return JSON.parse(trimmed) as ToolPayload
  } catch {
    const lines = trimmed
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      if (!lines[i].startsWith('{')) continue
      try {
        return JSON.parse(lines[i]) as ToolPayload
      } catch {
        /* try the line before */
      }
    }
    throw new Error(computerTexts().errors.pythonBadFormat)
  }
}

/** A tool failure; `missingPython` tells that search cannot work at all on this computer. */
export class ToolError extends Error {
  readonly missingPython: boolean

  /**
   * @param message - what went wrong, shown to the user
   * @param missingPython - whether the interpreter is missing
   */
  constructor(message: string, missingPython: boolean) {
    super(message)
    this.missingPython = missingPython
  }
}

/**
 * Runs web search or page reading as a Python process.
 *
 * @param pythonPath - the interpreter
 * @param cmd - which tool
 * @param args - what the model asked for, not trusted
 * @param maxResults - cap on search results
 * @param signal - Stop kills the process
 * @param maxChars - cap on page text
 * @param searxng - address of the person's SearXNG server, or '' for DuckDuckGo
 * @returns the tool's result
 * @throws {ToolError} on failure, timeout or abort
 */
export function runTool(
  pythonPath: string,
  cmd: 'web_search' | 'fetch_page',
  args: Record<string, unknown>,
  maxResults: number,
  signal?: AbortSignal,
  maxChars?: number,
  searxng = ''
): Promise<ToolPayload> {
  if (signal?.aborted) return Promise.reject(new ToolError(computerTexts().errors.stopped, false))
  const script = scriptPath()
  if (!existsSync(script)) {
    return Promise.reject(new ToolError(computerTexts().errors.noScript, false))
  }
  if (!pythonPath || !existsSync(pythonPath)) {
    return Promise.reject(new ToolError(computerTexts().errors.noPython, true))
  }

  const payload: Record<string, unknown> = { cmd, lingua: computerLanguage() }
  if (cmd === 'web_search') {
    const requested = Number(args.max_results ?? maxResults)
    payload.query = String(args.query ?? '')
    payload.max_results = Math.min(
      LIMITS.maxResultsCap,
      Math.max(1, Number.isFinite(requested) ? Math.round(requested) : maxResults)
    )
    payload.max_results = Math.min(payload.max_results as number, maxResults)
    if (searxng) payload.searxng = searxng
    const timelimit = args.timelimit
    if (timelimit === 'd' || timelimit === 'w' || timelimit === 'm' || timelimit === 'y') {
      payload.timelimit = timelimit
    }
    // Some models write "true" in quotes.
    if (args.notizie === true || args.notizie === 'true') payload.notizie = true
  } else {
    payload.url = String(args.url ?? '')
    if (maxChars) payload.max_caratteri = maxChars
    // What the page is read for: a long page then gives its useful parts, not only its start.
    const focus = oneLine(args.cerca, FOCUS_MAX)
    if (focus) payload.cerca = focus
  }

  return new Promise((resolve, reject) => {
    const child = spawn(pythonPath, [script], {
      // On Windows, without this a black window flashes at every search.
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONWARNINGS: 'ignore',
        PYTHONIOENCODING: 'utf-8'
      }
    })
    let stdout = ''
    let stderr = ''
    const timeoutMs = cmd === 'fetch_page' ? 20_000 : 60_000
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new ToolError(computerTexts().errors.toolTimeout, false))
    }, timeoutMs)
    // Stop also halts the search in progress, not just what would come after.
    const stop = () => {
      clearTimeout(timer)
      child.kill('SIGKILL')
      reject(new ToolError(computerTexts().errors.stopped, false))
    }
    signal?.addEventListener('abort', stop, { once: true })
    child.on('close', () => signal?.removeEventListener('abort', stop))
    // A process already closed rejects the write: without a listener the app would crash.
    child.stdin.on('error', () => undefined)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk
    })
    child.on('error', (error) => {
      clearTimeout(timer)
      console.error(error)
      reject(new ToolError(computerTexts().errors.noPython, (error as NodeJS.ErrnoException).code === 'ENOENT'))
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      try {
        const parsed = parseStdout(stdout)
        if (code !== 0 && parsed.error) {
          reject(new ToolError(String(parsed.error), false))
          return
        }
        resolve(parsed)
      } catch (error) {
        // Python's traceback is full of paths: it stays in the computer's log.
        if (stderr.trim()) console.error(stderr.trim().slice(0, 400))
        const missing = /No module named ['"]ddgs['"]/.test(stderr)
        const message = missing
          ? computerTexts().errors.noDdgs
          : error instanceof Error
            ? error.message
            : computerTexts().errors.pythonExit(code)
        reject(new ToolError(message, false))
      }
    })
    child.stdin.write(JSON.stringify(payload))
    child.stdin.end()
  })
}
