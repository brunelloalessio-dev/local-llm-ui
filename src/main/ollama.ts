import { rifiutaLaCalcolatrice } from '../shared/calcolatrice'
import { testoDelTurno } from '../shared/contesto'
import type { OllamaMessage, OllamaStatus, OllamaToolCall, Settings } from '../shared/types'
import { askOpenAi, openAiStatus, streamOpenAi } from './openaiCompat'

export type ToolDef = {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

export type StreamHandlers = {
  onContent: (delta: string) => void
  onThinking: (delta: string) => void
  signal: AbortSignal
}

export type StreamResult = {
  content: string
  thinking: string
  toolCalls: OllamaToolCall[]
  /** Token di domanda e risposta, se il server li conta. */
  token?: number
}

type AccCall = {
  id?: string
  name: string
  arguments: Record<string, unknown>
  raw: string
}

const CALCOLATRICE: ToolDef = {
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

/** La calcolatrice c'è sempre. Ricerca e lettura delle pagine solo a web acceso. */
export function toolsFor(maxResults: number, web: boolean): ToolDef[] {
  if (!web) return [CALCOLATRICE]
  const n = maxResults
  return [
    CALCOLATRICE,
    {
      type: 'function',
      function: {
        name: 'web_search',
        description:
          'Cerca in rete e restituisce titolo, URL e un breve riassunto per ogni risultato. ' +
          'Usa query specifiche in italiano o nella lingua delle fonti attese. ' +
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

function toApiMessage(message: OllamaMessage): Record<string, unknown> {
  const out: Record<string, unknown> = {
    role: message.role,
    content: testoDelTurno(message)
  }
  if (message.thinking) out.thinking = message.thinking
  if (message.tool_calls?.length) out.tool_calls = message.tool_calls
  if (message.tool_name) out.tool_name = message.tool_name
  if (message.images?.length) out.images = message.images
  return out
}

function applyName(call: AccCall, name: string): void {
  if (!name) return
  if (!call.name || name.startsWith(call.name)) {
    call.name = name
    return
  }
  if (!call.name.startsWith(name) && !call.name.includes(name)) call.name += name
}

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
      /* JSON ancora incompleto */
    }
    return
  }
  if (typeof incoming === 'object' && !Array.isArray(incoming)) {
    call.arguments = { ...call.arguments, ...(incoming as Record<string, unknown>) }
  }
}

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

export function explainOllamaError(status: number, body: string): string {
  const text = body.slice(0, 500)
  if (/not found/i.test(text) && /model/i.test(text)) {
    return 'Il modello non è installato in Ollama. Controlla il nome nel selettore, oppure scaricalo dal Terminale con ollama pull.'
  }
  if (/memory|out of memory|unable to allocate|Metal/i.test(text)) {
    return 'Ollama non ha abbastanza memoria per questo modello o per questo contesto. Chiudi le altre app, scegli un modello più piccolo, oppure nelle Impostazioni abbassa «Memoria della chat» (per esempio a 8192).'
  }
  if (status === 0 || /ECONNREFUSED|fetch failed|ENOTFOUND/i.test(text)) {
    return 'Ollama non è attivo. Aprilo e controlla l\'URL nelle impostazioni.'
  }
  return `Ollama ha risposto con un errore (${status}): ${text || 'nessun dettaglio'}`
}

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
      return { online: false, models: [], loaded: [], gestisceMemoria: true, error: `Ollama ha risposto ${tagsRes.status} su /api/tags.` }
    }
    const tags = (await tagsRes.json()) as {
      models?: { name?: string; model?: string; remote_model?: string; remote_host?: string }[]
    }
    const nome = (m: { name?: string; model?: string }) => m.name || m.model || ''
    const models = (tags.models || []).map(nome).filter(Boolean)
    const remoti = (tags.models || [])
      .filter((m) => m.remote_model || m.remote_host)
      .map(nome)
      .filter(Boolean)
    let loaded: string[] = []
    if (psRes.ok) {
      const ps = (await psRes.json()) as { models?: { name?: string; model?: string }[] }
      loaded = (ps.models || []).flatMap((m) => [m.name, m.model].filter((v): v is string => Boolean(v)))
    }
    return { online: true, models, loaded, remoti, gestisceMemoria: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: true,
      error: /abort|timeout/i.test(message)
        ? 'Ollama non risponde in tempo.'
        : 'Ollama non è attivo su questo indirizzo.'
    }
  }
}

export async function unloadModel(settings: Settings, model: string): Promise<void> {
  if (settings.provider === 'openai') {
    throw new Error('Con un server in formato OpenAI la memoria non si libera da qui.')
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
      // Stesso num_ctx della chat: se cambia, Ollama ricarica il modello.
      options: { temperature: 0.3, num_ctx: settings.numCtx },
      keep_alive: '30m'
    }),
    signal
  })
  if (!response.ok) return ''
  const data = (await response.json()) as { message?: { content?: string } }
  return data.message?.content || ''
}

export function modelIsLoaded(status: OllamaStatus, model: string): boolean {
  return status.loaded.some((name) => name === model || name.startsWith(`${model}:`) || model.startsWith(name))
}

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

  const invia = async (): Promise<Response> => {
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

  let response = await invia()
  let rifiuto = response.ok ? '' : await response.text().catch(() => '')
  if (rifiutaLaCalcolatrice(tools, rifiuto)) {
    delete body.tools
    response = await invia()
    rifiuto = response.ok ? '' : await response.text().catch(() => '')
  }
  if (!response.ok || !response.body) throw new Error(explainOllamaError(response.status, rifiuto))

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let content = ''
  let thinking = ''
  const calls: AccCall[] = []
  let token: number | undefined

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
