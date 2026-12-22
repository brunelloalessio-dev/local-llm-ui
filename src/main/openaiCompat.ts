import { refusesCalculator } from '../shared/calculator'
import { turnText } from '../shared/context'
import { parseExtraHeaders } from '../shared/extraHeaders'
import { modelNames } from '../shared/localServers'
import { externalService, isHomeAddress } from '../shared/modelLocation'
import type { OllamaMessage, OllamaStatus, OllamaToolCall, Settings } from '../shared/types'
import type { StreamHandlers, StreamResult, ToolDef } from './ollama'
import { computerTexts } from './language'

/** A tool call being assembled from the stream; `raw` collects argument fragments. */
type AccCall = {
  id?: string
  name: string
  arguments: Record<string, unknown>
  raw: string
}

/**
 * Normalises the server address so that it ends in `/v1`.
 *
 * @param url - as typed
 * @returns the base address, or empty
 * @example radice('http://127.0.0.1:1234/') // 'http://127.0.0.1:1234/v1'
 */
function apiRoot(url: string): string {
  const cleaned = url.trim().replace(/\/+$/, '')
  if (!cleaned) return ''
  if (/\/v1$/i.test(cleaned)) return cleaned
  return `${cleaned}/v1`
}

/**
 * Request headers: the key if there is one, then the extra ones (which can replace `Authorization`).
 *
 * @param settings - the key and the extra headers, both may be empty
 * @returns the headers
 */
function requestHeaders(settings: Pick<Settings, 'apiKey' | 'extraHeaders'>): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const key = settings.apiKey.trim()
  if (key) headers.Authorization = `Bearer ${key}`
  const extra = parseExtraHeaders(settings.extraHeaders)
  // A header is the same whatever its capitals: «authorization» must replace «Authorization», not join it.
  for (const name of Object.keys(extra)) {
    for (const own of Object.keys(headers)) if (own.toLowerCase() === name.toLowerCase()) delete headers[own]
  }
  return { ...headers, ...extra }
}

/** Whether the server is this computer or another one at home, such as LM Studio or Jan. */
function isHere(settings: Settings): boolean {
  const service = externalService(settings, '')
  return service === null || isHomeAddress(service)
}

/**
 * Turns a server error into words.
 *
 * @param status - HTTP status, 0 if unreachable
 * @param body - the error text
 * @param here - the server runs at home, where its settings can be changed
 * @returns the message to show
 */
function explainError(status: number, body: string, here: boolean): string {
  const text = body.replace(/\s+/g, ' ').trim().slice(0, 400)
  if (status === 401 || status === 403) return computerTexts().errors.badKey
  if (status === 404) return computerTexts().errors.badPath
  if (status === 0 || /ECONNREFUSED|fetch failed|ENOTFOUND/i.test(text)) {
    return computerTexts().errors.noServer
  }
  // Jan starts its models with 8,192, less than Fioca's instructions and tools with an answer after them.
  if (here && /context.{0,20}(size|length|window)|exceed.{0,30}context|n_ctx/i.test(text))
    return computerTexts().errors.serverContext
  if (/abort|timeout/i.test(text)) return computerTexts().errors.serverTimeout
  return computerTexts().errors.serverAnswered(status, text)
}

/**
 * Rebuilds a data URL from bare base64, guessing the type from its first characters.
 *
 * @param raw - the base64 image
 * @returns a PNG, WebP or (by default) JPEG data URL
 */
function imageDataUrl(raw: string): string {
  if (raw.startsWith('iVBOR')) return `data:image/png;base64,${raw}`
  if (raw.startsWith('UklGR')) return `data:image/webp;base64,${raw}`
  return `data:image/jpeg;base64,${raw}`
}

/**
 * Adds a tool name fragment.
 *
 * @param call - the call being assembled
 * @param name - the new fragment
 */
function applyName(call: AccCall, name: string): void {
  if (!name) return
  if (!call.name || name.startsWith(call.name)) {
    call.name = name
    return
  }
  if (!call.name.startsWith(name) && !call.name.includes(name)) call.name += name
}

/**
 * Adds argument data: JSON text arriving in pieces, or ready objects.
 *
 * @param call - the call being assembled
 * @param incoming - the new data
 */
function applyArgs(call: AccCall, incoming: unknown): void {
  if (incoming == null) return
  if (typeof incoming === 'string') {
    call.raw += incoming
    try {
      const parsed = JSON.parse(call.raw) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        call.arguments = parsed as Record<string, unknown>
      }
    } catch {
      /* JSON still incomplete */
    }
    return
  }
  if (typeof incoming === 'object' && !Array.isArray(incoming)) {
    call.arguments = { ...call.arguments, ...(incoming as Record<string, unknown>) }
  }
}

/**
 * Merges the tool calls of one stream chunk into those collected so far.
 *
 * @param acc - collected calls, modified in place
 * @param incoming - the chunk's `tool_calls`
 */
function accumulate(acc: AccCall[], incoming: unknown): void {
  if (!Array.isArray(incoming)) return
  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as {
      index?: number
      id?: string
      function?: { name?: string; arguments?: unknown }
    }
    const index = typeof item.index === 'number' ? item.index : acc.length === 0 ? 0 : acc.length
    while (acc.length <= index) acc.push({ name: '', arguments: {}, raw: '' })
    const call = acc[index]
    if (item.id) call.id = item.id
    applyName(call, item.function?.name || '')
    applyArgs(call, item.function?.arguments)
  }
}

/**
 * Converts one stored turn to the OpenAI format. Tool results must quote the id of the call
 * they answer, so the ids still waiting are passed along.
 *
 * @param message - the turn
 * @param pendingIds - ids of calls not yet answered
 * @returns the converted message and the ids still waiting
 */
function toApiTurn(message: OllamaMessage, pendingIds: string[]): { riga: Record<string, unknown>; attesi: string[] } {
  if (message.role === 'assistant' && message.tool_calls?.length) {
    const ids = message.tool_calls.map((call, i) => call.id || `call_${i + 1}`)
    return {
      attesi: ids,
      riga: {
        role: 'assistant',
        content: message.content || null,
        tool_calls: message.tool_calls.map((call, i) => ({
          id: ids[i],
          type: 'function',
          function: {
            name: call.function.name,
            arguments:
              typeof call.function.arguments === 'string'
                ? call.function.arguments
                : JSON.stringify(call.function.arguments ?? {})
          }
        }))
      }
    }
  }
  if (message.role === 'tool') {
    const id = pendingIds[0] || 'call_1'
    return {
      attesi: pendingIds.slice(1),
      riga: { role: 'tool', tool_call_id: id, content: message.content || '' }
    }
  }
  if (message.role === 'user' && message.images?.length) {
    const parts: Record<string, unknown>[] = []
    if (message.content) parts.push({ type: 'text', text: turnText(message) })
    for (const raw of message.images) {
      parts.push({ type: 'image_url', image_url: { url: imageDataUrl(raw) } })
    }
    return { attesi: pendingIds, riga: { role: 'user', content: parts } }
  }
  return {
    attesi: pendingIds,
    riga: { role: message.role === 'assistant' ? 'assistant' : 'user', content: turnText(message) }
  }
}

/**
 * The whole request history in OpenAI format.
 *
 * @param system - system prompt
 * @param messages - the chat context
 * @returns the messages to send
 */
function toApiMessages(system: string, messages: OllamaMessage[]): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [{ role: 'system', content: system }]
  let pendingIds: string[] = []
  for (const message of messages) {
    const converted = toApiTurn(message, pendingIds)
    pendingIds = converted.attesi
    out.push(converted.riga)
  }
  return out
}

/**
 * The collected calls in the app's format.
 *
 * @param calls - as assembled from the stream
 * @returns only those with a name, each with an id
 */
function toToolCalls(calls: AccCall[]): OllamaToolCall[] {
  return calls
    .filter((call) => call.name)
    .map((call, i) => ({
      id: call.id || `call_${i + 1}`,
      function: { name: call.name, arguments: call.arguments }
    }))
}

/**
 * The server's state and models. Never throws.
 *
 * @param settings - address and key
 * @returns the status; memory is never managed from here
 */
export async function openAiStatus(settings: Settings): Promise<OllamaStatus> {
  const root = apiRoot(settings.openaiBaseUrl)
  if (!root) {
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: false,
      error: computerTexts().errors.noAddress
    }
  }
  try {
    const response = await fetch(`${root}/models`, {
      headers: requestHeaders(settings),
      signal: AbortSignal.timeout(8000)
    })
    if (!response.ok) {
      const text = await response.text().catch(() => '')
      return {
        online: false,
        models: [],
        loaded: [],
        gestisceMemoria: false,
        error: explainError(response.status, text, isHere(settings))
      }
    }
    return { online: true, models: modelNames(await response.json()), loaded: [], gestisceMemoria: false }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: false,
      error: explainError(0, message, isHere(settings))
    }
  }
}

/**
 * A single request without streaming. See `askOnce`.
 *
 * @param settings - address and key
 * @param model - the model
 * @param system - instructions
 * @param user - the content
 * @param signal - aborts it
 * @returns the reply text, empty if there is no address or the server errors
 */
export async function askOpenAi(
  settings: Settings,
  model: string,
  system: string,
  user: string,
  signal: AbortSignal
): Promise<string> {
  const root = apiRoot(settings.openaiBaseUrl)
  if (!root) return ''
  const response = await fetch(`${root}/chat/completions`, {
    method: 'POST',
    headers: requestHeaders(settings),
    body: JSON.stringify({
      model,
      stream: false,
      temperature: 0.3,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ]
    }),
    signal
  })
  if (!response.ok) return ''
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content || ''
}

/**
 * Posts one completion, and again without tools when the server refuses the calculator.
 * `body` is the request: dropping the tools deletes `body.tools` before the second try.
 *
 * @param root - the `/v1` address
 * @param settings - the key and extra headers
 * @param body - the request, changed in place if the tools are dropped
 * @param tools - tools offered, or null
 * @param handlers - the abort signal lives here
 * @returns the response body
 * @throws a readable error, or the abort
 */
async function postCompletion(
  root: string,
  settings: Settings,
  body: Record<string, unknown>,
  tools: ToolDef[] | null,
  handlers: StreamHandlers
): Promise<ReadableStream<Uint8Array>> {
  /** Sends the request; called again if the tools have to be dropped. */
  const send = async (): Promise<Response> => {
    try {
      return await fetch(`${root}/chat/completions`, {
        method: 'POST',
        headers: requestHeaders(settings),
        body: JSON.stringify(body),
        signal: handlers.signal
      })
    } catch (error) {
      if (handlers.signal.aborted) throw error
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(explainError(0, message, isHere(settings)))
    }
  }

  let response = await send()
  let refusal = response.ok ? '' : await response.text().catch(() => '')
  if (refusesCalculator(tools, refusal)) {
    delete body.tools
    response = await send()
    refusal = response.ok ? '' : await response.text().catch(() => '')
  }
  if (!response.ok || !response.body) throw new Error(explainError(response.status, refusal, isHere(settings)))
  return response.body
}

/** Text and tool calls gathered while a completion is read. */
type StreamGather = { content: string; thinking: string; calls: AccCall[]; finished: boolean; here: boolean }

/**
 * Handles one server-sent event line (`data: …`).
 *
 * @param line - one line of the stream
 * @param gathered - text and calls so far, modified in place
 * @param handlers - receive the text as it arrives
 * @throws a readable error when the event itself is an error
 */
function consumeEvent(line: string, gathered: StreamGather, handlers: StreamHandlers): void {
  const trimmed = line.trim()
  if (!trimmed.startsWith('data:')) return
  const payload = trimmed.slice(5).trim()
  if (!payload || payload === '[DONE]') {
    if (payload === '[DONE]') gathered.finished = true
    return
  }
  let obj: {
    error?: { message?: string } | string
    choices?: {
      delta?: {
        content?: string | null
        reasoning?: string | null
        reasoning_content?: string | null
        thinking?: string | null
        tool_calls?: unknown
      }
    }[]
  }
  try {
    obj = JSON.parse(payload) as typeof obj
  } catch {
    return
  }
  if (obj.error) {
    const message = typeof obj.error === 'string' ? obj.error : obj.error.message || ''
    throw new Error(explainError(500, message, gathered.here))
  }
  const delta = obj.choices?.[0]?.delta
  if (!delta) return
  const thought = delta.reasoning_content || delta.reasoning || delta.thinking || ''
  if (thought) {
    gathered.thinking += thought
    handlers.onThinking(thought)
  }
  if (delta.content) {
    gathered.content += delta.content
    handlers.onContent(delta.content)
  }
  if (delta.tool_calls) accumulate(gathered.calls, delta.tool_calls)
}

/**
 * Reads a completion stream until it ends.
 *
 * @param body - the response body
 * @param handlers - receive the text as it arrives
 * @param here - the server runs at home (`isHere`)
 * @returns the whole answer with any tool calls
 * @throws a readable error from an event
 */
async function readEvents(
  body: ReadableStream<Uint8Array>,
  handlers: StreamHandlers,
  here: boolean
): Promise<StreamResult> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  const gathered: StreamGather = { content: '', thinking: '', calls: [], finished: false, here }

  while (!gathered.finished) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r/g, '')
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) consumeEvent(line, gathered, handlers)
  }
  if (buffer.trim()) consumeEvent(buffer.replace(/\r/g, ''), gathered, handlers)

  return { content: gathered.content, thinking: gathered.thinking, toolCalls: toToolCalls(gathered.calls) }
}

/**
 * Streams an answer from an OpenAI-style server. See `streamChat`.
 *
 * @param settings - address, key and temperature
 * @param model - the model
 * @param system - system prompt
 * @param messages - the chat context
 * @param tools - tools offered, or null
 * @param handlers - receive the text as it arrives
 * @returns the whole answer with any tool calls
 * @throws a readable error, or the abort
 */
export async function streamOpenAi(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null,
  handlers: StreamHandlers
): Promise<StreamResult> {
  const root = apiRoot(settings.openaiBaseUrl)
  if (!root) {
    throw new Error(computerTexts().errors.noAddress)
  }
  const body: Record<string, unknown> = {
    model,
    messages: toApiMessages(system, messages),
    stream: true,
    temperature: settings.temperature
  }
  if (tools?.length) body.tools = tools
  const stream = await postCompletion(root, settings, body, tools, handlers)
  return readEvents(stream, handlers, isHere(settings))
}
