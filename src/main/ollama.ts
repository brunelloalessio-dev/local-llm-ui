import { PROPOSAL_TOOL } from '../shared/automationProposal'
import { refusesCalculator } from '../shared/calculator'
import { turnText } from '../shared/context'
import type { OllamaMessage, OllamaStatus, OllamaToolCall, Settings } from '../shared/types'
import { askOpenAi, openAiStatus, streamOpenAi } from './openaiCompat'
import { computerTexts } from './language'

/** A tool offered to the model. */
export type ToolDef = {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

/** Where the pieces of a streamed answer go, and how to stop it. */
export type StreamHandlers = {
  onContent: (delta: string) => void
  onThinking: (delta: string) => void
  signal: AbortSignal
}

/** A finished streamed answer. */
export type StreamResult = {
  content: string
  thinking: string
  toolCalls: OllamaToolCall[]
  /** Tokens of question and answer, if the server counts them. */
  token?: number
}

/** A tool call being assembled from the stream; `raw` collects argument fragments. */
type AccCall = {
  id?: string
  name: string
  arguments: Record<string, unknown>
  raw: string
}

/** The calculator tool. The model reads these Italian texts. */
const CALCULATOR_TOOL: ToolDef = {
  type: 'function',
  function: {
    name: 'calcola',
    description:
      'Fa un calcolo esatto. Scrivi una sola espressione con + - * / ^ e parentesi. ' +
      'Decimali con il punto, senza separatore delle migliaia: 1.847,30 si scrive 1847.30. ' +
      'Le percentuali sono moltiplicazioni: IVA al 22% è *1.22, sconto del 15% è *0.85.',
    parameters: {
      type: 'object',
      properties: {
        espressione: { type: 'string', description: 'Per esempio (127.45+89.90)*1.22' }
      },
      required: ['espressione']
    }
  }
}

/** The tool that proposes a request that starts on its own. It only proposes: the user confirms. */
const PROPOSAL_TOOL_DEF: ToolDef = {
  type: 'function',
  function: {
    name: PROPOSAL_TOOL,
    description:
      "Propone all'utente una richiesta che parte da sola a un'ora fissa (per esempio «ogni mattina alle 8 dammi le notizie»). " +
      "Non crea niente: l'utente vede una scheda e conferma lui. Usalo solo se chiede di ripetere qualcosa nel tempo, mai per una domanda singola.",
    parameters: {
      type: 'object',
      properties: {
        richiesta: { type: 'string', description: 'Il testo che Fioca scriverà al modello a ogni appuntamento.' },
        ora: { type: 'string', description: 'Ora di partenza, HH:MM, per esempio 08:30.' },
        giorni: {
          type: 'array',
          items: { type: 'integer' },
          description: 'Giorni della settimana, 0 domenica, 1 lunedì … 6 sabato. Vuoto: ogni giorno.'
        },
        nome: { type: 'string', description: 'Nome breve, al massimo 40 caratteri.' },
        cerca_in_rete: { type: 'boolean', description: 'true se la richiesta ha bisogno di notizie o dati di oggi.' }
      },
      required: ['richiesta', 'ora']
    }
  }
}

/**
 * The tools to offer. The calculator is always there; search and page reading only with web on;
 * the proposal of an automation only where one can be proposed.
 *
 * @param maxResults - cap on search results
 * @param web - whether web search is on
 * @param canPropose - false inside a chat written by an automation
 * @returns the tool definitions
 */
export function toolsFor(maxResults: number, web: boolean, canPropose = false): ToolDef[] {
  const base = canPropose ? [CALCULATOR_TOOL, PROPOSAL_TOOL_DEF] : [CALCULATOR_TOOL]
  if (!web) return base
  const n = maxResults
  return [
    ...base,
    {
      type: 'function',
      function: {
        name: 'web_search',
        description:
          'Cerca in rete e restituisce titolo, URL e un breve riassunto per ogni risultato. ' +
          'Usa query specifiche nella lingua della richiesta o in quella delle fonti attese. ' +
          'Per notizie recenti imposta timelimit a d (giorno), w (settimana), m (mese) o y (anno). ' +
          'Non inserire anni passati nella query.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Query di ricerca, precisa e non troppo lunga.' },
            max_results: {
              type: 'integer',
              description: `Numero di risultati, da 1 a ${n}. Predefinito: ${n}.`
            },
            timelimit: {
              type: 'string',
              description: 'Filtro temporale: d (giorno), w (settimana), m (mese), y (anno).',
              enum: ['d', 'w', 'm', 'y']
            },
            notizie: {
              type: 'boolean',
              description: 'true per cercare tra gli articoli di giornale: ogni risultato ha la sua data.'
            }
          },
          required: ['query']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'fetch_page',
        description:
          'Scarica una pagina e ne estrae il testo. Usala sulle 2-4 fonti più utili dopo la ricerca, non su tutte.',
        parameters: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'URL completo http o https della pagina da leggere.' }
          },
          required: ['url']
        }
      }
    }
  ]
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
export function mergeToolCalls(acc: AccCall[], incoming: unknown): void {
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
  if (/memory|out of memory|unable to allocate|Metal/i.test(text)) {
    return computerTexts().errors.notEnoughMemory
  }
  if (status === 0 || /ECONNREFUSED|fetch failed|ENOTFOUND/i.test(text)) {
    return computerTexts().errors.ollamaCheckUrl
  }
  return computerTexts().errors.ollamaAnswered(status, text)
}

/**
 * What the model server offers right now. Never throws: problems end up in `error`.
 *
 * @param settings - chooses the server type and address
 * @returns online state, installed, loaded and remote models
 */
export async function ollamaStatus(settings: Settings): Promise<OllamaStatus> {
  if (settings.provider === 'openai') return openAiStatus(settings)
  const baseUrl = settings.ollamaUrl
  const root = baseUrl.replace(/\/+$/, '')
  try {
    const [tagsRes, psRes] = await Promise.all([
      fetch(`${root}/api/tags`, { signal: AbortSignal.timeout(2500) }),
      fetch(`${root}/api/ps`, { signal: AbortSignal.timeout(2500) })
    ])
    if (!tagsRes.ok) {
      return {
        online: false,
        models: [],
        loaded: [],
        gestisceMemoria: true,
        error: computerTexts().errors.ollamaTags(tagsRes.status)
      }
    }
    const tags = (await tagsRes.json()) as {
      models?: { name?: string; model?: string; remote_model?: string; remote_host?: string }[]
    }
    /** A model's name: the API uses either field. */
    const nameOf = (m: { name?: string; model?: string }) => m.name || m.model || ''
    const models = (tags.models || []).map(nameOf).filter(Boolean)
    const remote = (tags.models || [])
      .filter((m) => m.remote_model || m.remote_host)
      .map(nameOf)
      .filter(Boolean)
    let loaded: string[] = []
    if (psRes.ok) {
      const ps = (await psRes.json()) as { models?: { name?: string; model?: string }[] }
      loaded = (ps.models || []).flatMap((m) => [m.name, m.model].filter((v): v is string => Boolean(v)))
    }
    return { online: true, models, loaded, remoti: remote, gestisceMemoria: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: true,
      error: /abort|timeout/i.test(message)
        ? computerTexts().errors.ollamaTimeout
        : computerTexts().errors.ollamaNotAtAddress
    }
  }
}

/**
 * Frees the memory used by a model.
 *
 * @param settings - the server
 * @param model - which model
 * @throws if the server cannot do it
 */
export async function unloadModel(settings: Settings, model: string): Promise<void> {
  if (settings.provider === 'openai') {
    throw new Error(computerTexts().errors.cannotUnload)
  }
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  const response = await fetch(`${root}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, keep_alive: 0 }),
    signal: AbortSignal.timeout(20000)
  })
  const text = await response.text()
  if (!response.ok) throw new Error(explainOllamaError(response.status, text))
}

/**
 * A single request without streaming, for titles, summaries and notes.
 *
 * @param settings - the server
 * @param model - the model
 * @param system - instructions
 * @param user - the content
 * @param signal - aborts it
 * @returns the reply text, empty if the server answers with an error
 */
export async function askOnce(
  settings: Settings,
  model: string,
  system: string,
  user: string,
  signal: AbortSignal
): Promise<string> {
  if (settings.provider === 'openai') return askOpenAi(settings, model, system, user, signal)
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  const response = await fetch(`${root}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      think: false,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      // ! Same num_ctx as the chat: if it changes, Ollama reloads the model.
      options: { temperature: 0.3, num_ctx: settings.numCtx },
      keep_alive: '30m'
    }),
    signal
  })
  if (!response.ok) return ''
  const data = (await response.json()) as { message?: { content?: string } }
  return data.message?.content || ''
}

/**
 * Whether a model is already in memory.
 *
 * @param status - from `ollamaStatus`
 * @param model - the name, with or without tag
 * @returns true if loaded
 */
export function modelIsLoaded(status: OllamaStatus, model: string): boolean {
  return status.loaded.some((name) => name === model || name.startsWith(`${model}:`) || model.startsWith(name))
}

/**
 * Asks the model for an answer and streams it. If the model refuses the only tool offered,
 * the calculator, it asks again without tools.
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
export async function streamChat(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null,
  handlers: StreamHandlers
): Promise<StreamResult> {
  if (settings.provider === 'openai') {
    return streamOpenAi(settings, model, system, messages, tools, handlers)
  }
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  const body: Record<string, unknown> = {
    model,
    messages: [{ role: 'system', content: system }, ...messages.map(toApiMessage)],
    stream: true,
    think: settings.think,
    options: {
      num_ctx: settings.numCtx,
      temperature: settings.temperature
    },
    keep_alive: '30m'
  }
  if (tools?.length) body.tools = tools

  /** Sends the request; called again if the tools have to be dropped. */
  const send = async (): Promise<Response> => {
    try {
      return await fetch(`${root}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: handlers.signal
      })
    } catch (error) {
      if (handlers.signal.aborted) throw error
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(explainOllamaError(0, message))
    }
  }

  let response = await send()
  let refusal = response.ok ? '' : await response.text().catch(() => '')
  if (refusesCalculator(tools, refusal)) {
    delete body.tools
    response = await send()
    refusal = response.ok ? '' : await response.text().catch(() => '')
  }
  if (!response.ok || !response.body) throw new Error(explainOllamaError(response.status, refusal))

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let content = ''
  let thinking = ''
  const calls: AccCall[] = []
  let token: number | undefined

  /** Handles one line of the stream, which is a JSON object. */
  const consume = (line: string) => {
    const trimmed = line.trim()
    if (!trimmed) return
    let obj: {
      error?: string
      message?: { content?: string; thinking?: string; tool_calls?: unknown }
      done?: boolean
      prompt_eval_count?: number
      eval_count?: number
    }
    try {
      obj = JSON.parse(trimmed) as typeof obj
    } catch {
      return
    }
    if (obj.error) throw new Error(explainOllamaError(500, obj.error))
    const delta = obj.message?.content || ''
    const thought = obj.message?.thinking || ''
    if (thought) {
      thinking += thought
      handlers.onThinking(thought)
    }
    if (delta) {
      content += delta
      handlers.onContent(delta)
    }
    if (obj.message?.tool_calls) mergeToolCalls(calls, obj.message.tool_calls)
    if (obj.done && obj.prompt_eval_count) token = obj.prompt_eval_count + (obj.eval_count || 0)
  }

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) consume(line)
  }
  buffer += decoder.decode()
  if (buffer.trim()) consume(buffer)

  return {
    content,
    thinking,
    token,
    toolCalls: calls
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
