// A minimal MCP client over standard input and output: one JSON message per line. It speaks the
// 2026-07-28 revision (no handshake, version and capabilities on every request) and falls back to
// the older `initialize` handshake. Only listing and calling tools.
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'child_process'
import { homedir } from 'os'
import { delimiter, join } from 'path'
import { app } from 'electron'
import { MCP_CALL_SECONDS, MCP_START_SECONDS } from '../../shared/limits'
import { cutText, isObject } from '../../shared/validate'
import { quoteForCmd, type McpToolInfo } from '../../shared/mcp'

const MODERN = '2026-07-28'
const LEGACY = '2025-06-18'
/** How long the first question may go unanswered before trying the old handshake, in milliseconds. */
const PROBE_MS = 10_000
/** A line longer than this is not a message: the program is stopped rather than filling memory. */
const LINE_MAX = 4_000_000
/** Most pages of a tool list. */
const PAGES_MAX = 10

type Waiting = { resolve: (value: Record<string, unknown>) => void; reject: (error: Error) => void }

/**
 * The environment of the programs. An app opened from the Dock has a very short PATH, without the
 * folders where `npx`, `uvx` and Homebrew programs live.
 */
function environment(): NodeJS.ProcessEnv {
  if (process.platform === 'win32') return process.env
  const extra = ['/opt/homebrew/bin', '/usr/local/bin', join(homedir(), '.local/bin')]
  return { ...process.env, PATH: [process.env.PATH, ...extra].filter(Boolean).join(delimiter) }
}

/**
 * Starts the program. On Windows `npx` and similar are `.cmd` files, which need the shell.
 */
function start(command: string, args: string[]): ChildProcessWithoutNullStreams {
  const options = { cwd: homedir(), env: environment(), windowsHide: true }
  if (process.platform !== 'win32') return spawn(command, args, options)
  const quoted = [command, ...args].map(quoteForCmd)
  return spawn(quoted[0], quoted.slice(1), { ...options, shell: true })
}

/** One running program. */
export class McpClient {
  private readonly child: ChildProcessWithoutNullStreams
  private readonly waiting = new Map<number, Waiting>()
  private buffer = ''
  private next = 1
  private modern = false
  /** True once the program has exited: a new client is needed. */
  closed = false

  /**
   * @param command program to run
   * @param args its arguments
   */
  constructor(command: string, args: string[]) {
    this.child = start(command, args)
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', (chunk: string) => this.read(chunk))
    // Programs write their logs here: it must be drained, and it is not an error.
    this.child.stderr.resume()
    this.child.stdin.on('error', () => undefined)
    this.child.on('error', (error) => this.end(error.message))
    this.child.on('close', (code) => this.end(`exit ${code}`))
  }

  /**
   * Finds out which revision the program speaks.
   *
   * @throws if it does not start or answer
   */
  async connect(): Promise<void> {
    this.modern = true
    try {
      await this.request('server/discover', {}, PROBE_MS)
      return
    } catch (error) {
      if (this.closed) throw error
    }
    this.modern = false
    try {
      await this.request(
        'initialize',
        { protocolVersion: LEGACY, capabilities: {}, clientInfo: this.info() },
        MCP_START_SECONDS * 1000
      )
      this.send({ method: 'notifications/initialized' })
    } catch (error) {
      if (this.closed) throw error
      // A new program that was only slow to start refuses `initialize`.
      this.modern = true
      await this.request('server/discover', {}, PROBE_MS)
    }
  }

  /** What the program offers. */
  async listTools(): Promise<McpToolInfo[]> {
    const tools: McpToolInfo[] = []
    let cursor: unknown
    for (let page = 0; page < PAGES_MAX; page += 1) {
      const result = await this.request('tools/list', cursor ? { cursor } : {}, MCP_START_SECONDS * 1000)
      for (const item of Array.isArray(result.tools) ? result.tools : []) {
        if (!isObject(item) || !cutText(item.name, 200)) continue
        const schema = isObject(item.inputSchema) ? item.inputSchema : { type: 'object', properties: {} }
        tools.push({ name: cutText(item.name, 200), description: cutText(item.description, 2000), schema })
      }
      cursor = result.nextCursor
      if (!cursor) break
    }
    return tools
  }

  /**
   * Runs one function.
   *
   * @param name the function
   * @param args what the model asked for, not trusted
   * @param signal Stop cancels the call
   * @returns the text of the result, and whether the program says it failed
   * @throws if the program does not answer or asks for something Fioca does not do
   */
  async callTool(
    name: string,
    args: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<{ text: string; failed: boolean }> {
    const result = await this.request('tools/call', { name, arguments: args }, MCP_CALL_SECONDS * 1000, signal)
    if (result.resultType === 'input_required') throw new Error('input_required')
    const parts = (Array.isArray(result.content) ? result.content : [])
      .map((part) => (isObject(part) && part.type === 'text' ? String(part.text ?? '') : ''))
      .filter(Boolean)
    const text = parts.join('\n') || (result.structuredContent ? JSON.stringify(result.structuredContent) : '')
    return { text, failed: result.isError === true }
  }

  /** Stops the program. */
  close(): void {
    this.end('closed')
    this.child.stdin.end()
    // On Windows the child is `cmd.exe`: the program under it must go too.
    if (process.platform === 'win32' && this.child.pid)
      execFile('taskkill', ['/pid', String(this.child.pid), '/T', '/F'], { windowsHide: true }, () => undefined)
    else this.child.kill()
  }

  /** How Fioca introduces itself. */
  private info() {
    return { name: 'Fioca', version: app.getVersion?.() ?? '0' }
  }

  /** Writes one message, unless the program is gone. */
  private send(message: Record<string, unknown>): void {
    if (!this.closed) this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
  }

  /** Sends a question and waits for its answer, a time limit or Stop. */
  private request(
    method: string,
    params: Record<string, unknown>,
    timeoutMs: number,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> {
    if (this.closed) return Promise.reject(new Error('closed'))
    if (signal?.aborted) return Promise.reject(new Error('stopped'))
    const id = this.next++
    const meta = {
      'io.modelcontextprotocol/protocolVersion': MODERN,
      'io.modelcontextprotocol/clientCapabilities': {},
      'io.modelcontextprotocol/clientInfo': this.info()
    }
    return new Promise((resolve, reject) => {
      /** Resolves the call once, whichever of reply, error or timeout comes first. */
      const done = () => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', stop)
        this.waiting.delete(id)
      }
      /** Gives up on this call and tells the program. */
      const giveUp = (reason: string) => {
        done()
        this.send({ method: 'notifications/cancelled', params: { requestId: id } })
        reject(new Error(reason))
      }
      /** Gives up the call because the user stopped the reply. */
      const stop = () => giveUp('stopped')
      const timer = setTimeout(() => giveUp('timeout'), timeoutMs)
      signal?.addEventListener('abort', stop, { once: true })
      this.waiting.set(id, {
        resolve: (value) => {
          done()
          resolve(value)
        },
        reject: (error) => {
          done()
          reject(error)
        }
      })
      this.send({ id, method, params: this.modern ? { ...params, _meta: meta } : params })
    })
  }

  /** Collects the output and cuts it into lines. */
  private read(chunk: string): void {
    this.buffer += chunk
    let at = this.buffer.indexOf('\n')
    while (at >= 0) {
      this.handle(this.buffer.slice(0, at))
      this.buffer = this.buffer.slice(at + 1)
      at = this.buffer.indexOf('\n')
    }
    if (this.buffer.length > LINE_MAX) this.close()
  }

  /** One line from the program: an answer, or a question of its own. */
  private handle(line: string): void {
    let message: unknown
    try {
      message = JSON.parse(line)
    } catch {
      return
    }
    if (!isObject(message)) return
    // Older programs may ask things of the client: only `ping` is answered.
    if (typeof message.method === 'string') {
      if (message.id === undefined) return
      const reply = message.method === 'ping' ? { result: {} } : { error: { code: -32601, message: 'Not supported' } }
      this.send({ id: message.id, ...reply })
      return
    }
    const waiting = this.waiting.get(Number(message.id))
    if (!waiting) return
    if (message.error) {
      const error = isObject(message.error) ? cutText(message.error.message, 300) : ''
      waiting.reject(new Error(error || 'error'))
    } else waiting.resolve(isObject(message.result) ? message.result : {})
  }

  /** Marks the program as gone and fails whatever was waiting. */
  private end(reason: string): void {
    if (this.closed) return
    this.closed = true
    for (const waiting of this.waiting.values()) waiting.reject(new Error(reason))
  }
}
