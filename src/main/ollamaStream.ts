// The streamed chat with Ollama, and the wording of its errors. Freeing a model's memory
// uses the same wording, so it lives here rather than beside the request.
import { refusesCalculator } from '../shared/calculator'
import { turnText } from '../shared/context'
import { ollamaKeepAlive } from '../shared/modelStay'
import type { OllamaMessage, Settings } from '../shared/types'
import { computerTexts } from './language'
import type { StreamHandlers, StreamResult, StreamTiming, ToolDef } from './ollama'

/** A tool call being assembled from the stream; `raw` collects argument fragments. */
type AccCall = {
  id?: string
  name: string
  arguments: Record<string, unknown>
  raw: string
}

/** One JSON object from Ollama's stream. */
type StreamChunk = {
  error?: string
  message?: { content?: string; thinking?: string; tool_calls?: unknown }
  done?: boolean
  prompt_eval_count?: number
  eval_count?: number
  /** Nanoseconds spent writing the tokens. */
  eval_duration?: number
  /** Nanoseconds spent loading the model. */
  load_duration?: number
}

/** What a stream has produced so far. */
type StreamAccum = {
  content: string
  thinking: string
  calls: AccCall[]
  token?: number
  timing?: StreamTiming
}

/**
 * Converts a stored turn to Ollama's message format.
 *
 * @param message - the turn
 * @returns the message to send, with only the fields present
 */
function toApiMessage(message: OllamaMessage): Record<string, unknown> {
  const out: Record<string, unknown> = {
    role: message.role,
    content: turnText(message)
  }
  if (message.thinking) out.thinking = message.thinking
  if (message.tool_calls?.length) out.tool_calls = message.tool_calls
  if (message.tool_name) out.tool_name = message.tool_name
  if (message.images?.length) out.images = message.images
  return out
}

/**
 * Adds a tool name fragment. Some servers repeat the whole name, others send it in pieces.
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
 * Merges the tool calls of one stream chunk into those collected so far. Without an index,
 * a chunk continues the last call if the names are compatible.
 *
 * @param acc - collected calls, modified in place
 * @param incoming - the chunk's `tool_calls`
 */
function mergeToolCalls(acc: AccCall[], incoming: unknown): void {
  if (!Array.isArray(incoming)) return
  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as {
      index?: number
      id?: string
      function?: { index?: number; name?: string; arguments?: unknown }
    }
    const explicit = typeof item.index === 'number' ? item.index : item.function?.index
    const index = typeof explicit === 'number' ? explicit : acc.length === 0 ? 0 : -1
    let call: AccCall
    if (index >= 0) {
      while (acc.length <= index) acc.push({ name: '', arguments: {}, raw: '' })
      call = acc[index]
    } else {
      const name = item.function?.name || ''
      const last = acc[acc.length - 1]
      if (last && (!last.name || last.name === name || name.startsWith(last.name) || last.name.startsWith(name))) {
        call = last
      } else {
        call = { name: '', arguments: {}, raw: '' }
        acc.push(call)
      }
    }
    if (item.id) call.id = item.id
    applyName(call, item.function?.name || '')
    applyArgs(call, item.function?.arguments)
  }
}

/**
 * Turns an Ollama error into advice the user can act on.
 *
 * @param status - HTTP status, 0 if unreachable
 * @param body - the error text
 * @returns the message to show
 */
export function explainOllamaError(status: number, body: string): string {
  const text = body.slice(0, 500)
  if (/not found/i.test(text) && /model/i.test(text)) {
    return computerTexts().errors.modelMissing
  }
  // A model that cannot see, where nothing reads the photo for it (Windows has no Vision).
  if (/multimodal|does not support (?:images|vision)|image input/i.test(text)) return computerTexts().errors.modelBlind
  if (/memory|out of memory|unable to allocate|Metal/i.test(text)) {
    return computerTexts().errors.notEnoughMemory
  }
  if (status === 0 || /ECONNREFUSED|fetch failed|ENOTFOUND/i.test(text)) {
    return computerTexts().errors.ollamaCheckUrl
  }
  return computerTexts().errors.ollamaAnswered(status, text)
}

/**
 * The body of one streamed chat. `num_ctx` matches every other request to this server.
 *
 * @param settings - the server and options
 * @param model - the model
 * @param system - system prompt
 * @param messages - the chat context
 * @param tools - tools offered, or null
 * @returns the JSON body
 */
export function chatBody(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'system', content: system }, ...messages.map(toApiMessage)],
    stream: true,
    think: settings.think,
    // ! Same num_ctx as titles and summaries: a different one makes Ollama reload the model.
    // keep_alive only says when to unload; it must not be paired with a different num_ctx.
    options: {
      num_ctx: settings.numCtx,
      temperature: settings.temperature
    },
    keep_alive: ollamaKeepAlive(settings.modelStay)
  }
  if (tools?.length) body.tools = tools
  return body
}

/**
 * Posts one chat request. An abort is rethrown as it is; anything else becomes a readable error.
 *
 * @param root - server address without a trailing slash
 * @param body - the JSON body, already built
 * @param signal - aborts it
 * @returns the HTTP response
 */
async function postChat(root: string, body: Record<string, unknown>, signal: AbortSignal): Promise<Response> {
  try {
    return await fetch(`${root}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal
    })
  } catch (error) {
    if (signal.aborted) throw error
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(explainOllamaError(0, message))
  }
}

/**
 * How a request is asked again after the model wrote a tool call Ollama could not read: first with
 * «Ragiona» on, then without tools at all.
 * * Measured on 15/12/2026 with gemma4: 5 broken calls in 28 questions without «Ragiona», none with it.
 */
type CallStage = 0 | 1 | 2

/** Said to the model, last, when it answers without tools: so it does not tell of things it never did. */
const NO_TOOLS_NOTE =
  'In questa risposta non puoi usare strumenti. Non dire di aver fatto, impostato, aggiunto, salvato o cercato qualcosa: se serviva uno strumento, dillo e spiega cosa può fare l’utente.'

/**
 * The body of a request at one stage of its tries.
 *
 * @param body - the body of the first try, not changed
 * @param stage - 0 as it is, 1 with «Ragiona» on, 2 without tools and with the note
 * @returns the body to send
 */
function bodyAt(body: Record<string, unknown>, stage: CallStage): Record<string, unknown> {
  if (stage === 0) return body
  if (stage === 1) return { ...body, think: true }
  const { tools: _dropped, ...rest } = body
  // ! At the end of the last message, as the time is: some templates refuse a system message after the first.
  const messages = [...(body.messages as { role: string; content: string }[])]
  const last = messages.at(-1)
  if (last) messages[messages.length - 1] = { ...last, content: `${last.content}\n\n[${NO_TOOLS_NOTE}]` }
  return { ...rest, messages }
}

/**
 * Opens a streaming chat with Ollama. If the model has no calculator support it retries without
 * tools; if it wrote a tool call Ollama cannot read, it retries as `bodyAt` says.
 *
 * @param settings - the server and options
 * @param model - the model
 * @param system - system prompt
 * @param messages - the chat context
 * @param tools - tools offered, or null
 * @param signal - aborts it
 * @param from - the stage to start from: later than 0 after a broken call inside a stream
 * @returns the response body
 * @throws a readable error, or the abort
 */
async function openOllamaChat(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null,
  signal: AbortSignal,
  from: CallStage = 0
): Promise<ReadableStream<Uint8Array>> {
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  const first = chatBody(settings, model, system, messages, tools)
  let body = bodyAt(first, first.tools ? from : 0)
  let response = await postChat(root, body, signal)
  let refusal = response.ok ? '' : await response.text().catch(() => '')
  if (refusesCalculator(tools, refusal)) {
    delete body.tools
    response = await postChat(root, body, signal)
    refusal = response.ok ? '' : await response.text().catch(() => '')
  }
  // A model that writes a tool call Ollama cannot read (gemma4, now and then) tries again with «Ragiona»,
  // and then answers without tools: better a plain answer than an error card.
  for (let stage = from; stage < 2 && body.tools && retries(refusal, stage); stage++) {
    // A model without «Ragiona» refuses the first of the two: it goes straight to the answer without tools.
    body = bodyAt(first, (stage + 1) as CallStage)
    response = await postChat(root, body, signal)
    refusal = response.ok ? '' : await response.text().catch(() => '')
  }
  if (!response.ok || !response.body) throw new Error(explainOllamaError(response.status, refusal))
  return response.body
}

/**
 * Whether a refusal moves the request to its next stage.
 *
 * @param refusal - the text of the error answer
 * @param stage - the stage that was refused
 * @returns true for a broken tool call, and at the «Ragiona» stage also for a model that cannot reason
 */
function retries(refusal: string, stage: CallStage): boolean {
  return brokenToolCall(refusal) || (stage === 1 && /think/i.test(refusal))
}

/**
 * Whether Ollama refused the request because the model wrote a tool call it could not read.
 *
 * @param refusal - the text of the error answer, empty when there was none
 * @returns true for «invalid arguments in call to tool»
 * @example brokenToolCall('{"error":"invalid arguments in call to tool \\"meteo\\""}') // true
 */
export function brokenToolCall(refusal: string): boolean {
  return /invalid arguments in call to tool/i.test(refusal)
}

/** A tool call the model wrote that Ollama could not read, reported half way through the stream. */
class BrokenCallError extends Error {}

/**
 * Folds one line of the stream into the answer so far. A blank or broken line changes nothing.
 *
 * @param line - one line, a JSON object
 * @param acc - the answer so far, modified in place
 * @param handlers - receive the text as it arrives
 */
function consumeStreamLine(line: string, acc: StreamAccum, handlers: StreamHandlers): void {
  const trimmed = line.trim()
  if (!trimmed) return
  let obj: StreamChunk
  try {
    obj = JSON.parse(trimmed) as StreamChunk
  } catch {
    return
  }
  if (obj.error) {
    const readable = explainOllamaError(500, obj.error)
    throw brokenToolCall(obj.error) ? new BrokenCallError(readable) : new Error(readable)
  }
  const delta = obj.message?.content || ''
  const thought = obj.message?.thinking || ''
  if (thought) {
    acc.thinking += thought
    handlers.onThinking(thought)
  }
  if (delta) {
    acc.content += delta
    handlers.onContent(delta)
  }
  if (obj.message?.tool_calls) mergeToolCalls(acc.calls, obj.message.tool_calls)
  if (obj.done && obj.prompt_eval_count) acc.token = obj.prompt_eval_count + (obj.eval_count || 0)
  if (obj.done && obj.eval_count && obj.eval_duration) {
    acc.timing = {
      tokens: obj.eval_count,
      genMs: obj.eval_duration / 1e6,
      loadMs: (obj.load_duration || 0) / 1e6
    }
  }
}

/**
 * Reads the whole NDJSON stream into one answer.
 *
 * @param body - the response body
 * @param handlers - receive the text as it arrives
 * @returns the whole answer with any tool calls
 */
async function readOllamaStream(body: ReadableStream<Uint8Array>, handlers: StreamHandlers): Promise<StreamResult> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  const acc: StreamAccum = { content: '', thinking: '', calls: [] }
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) consumeStreamLine(line, acc, handlers)
  }
  buffer += decoder.decode()
  if (buffer.trim()) consumeStreamLine(buffer, acc, handlers)
  return {
    content: acc.content,
    thinking: acc.thinking,
    token: acc.token,
    timing: acc.timing,
    toolCalls: acc.calls
      .filter((call) => call.name)
      .map((call) => ({
        ...(call.id ? { id: call.id } : {}),
        function: {
          name: call.name,
          arguments: call.arguments
        }
      }))
  }
}

/**
 * Asks Ollama for an answer and streams it.
 *
 * @param settings - the server and options
 * @param model - the model
 * @param system - system prompt
 * @param messages - the chat context
 * @param tools - tools offered, or null
 * @param handlers - receive the text as it arrives
 * @returns the whole answer with any tool calls
 * @throws a readable error, or the abort
 */
export async function streamOllama(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null,
  handlers: StreamHandlers
): Promise<StreamResult> {
  // The same error can also arrive inside the stream, after the request was accepted: it gets the same
  // second try and then the answer without tools, as long as no word of the answer reached the screen.
  for (let attempt = 0; ; attempt++) {
    const stage = Math.min(attempt, 2) as CallStage
    const stream = await openOllamaChat(settings, model, system, messages, tools, handlers.signal, stage)
    const seen = { content: false, thinking: false }
    const watched: StreamHandlers = {
      signal: handlers.signal,
      onContent: (delta) => {
        seen.content ||= delta.length > 0
        handlers.onContent(delta)
      },
      onThinking: (delta) => {
        seen.thinking ||= delta.length > 0
        handlers.onThinking(delta)
      }
    }
    try {
      return await readOllamaStream(stream, watched)
    } catch (error) {
      if (!(error instanceof BrokenCallError) || seen.content || !tools?.length || attempt >= 2) throw error
      // * The thinking of the try that failed stays on screen: the new one starts on its own paragraph.
      if (seen.thinking) handlers.onThinking('\n\n')
    }
  }
}
