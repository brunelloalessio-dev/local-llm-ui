import { rifiutaLaCalcolatrice } from '../shared/calcolatrice'
import { testoDelTurno } from '../shared/contesto'
import type { OllamaMessage, OllamaStatus, OllamaToolCall, Settings } from '../shared/types'
import type { StreamHandlers, StreamResult, ToolDef } from './ollama'

type AccCall = {
  id?: string
  name: string
  arguments: Record<string, unknown>
  raw: string
}

function radice(url: string): string {
  const pulito = url.trim().replace(/\/+$/, '')
  if (!pulito) return ''
  if (/\/v1$/i.test(pulito)) return pulito
  return `${pulito}/v1`
}

function intestazioni(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const chiave = apiKey.trim()
  if (chiave) headers.Authorization = `Bearer ${chiave}`
  return headers
}

function spiega(status: number, body: string): string {
  const text = body.replace(/\s+/g, ' ').trim().slice(0, 400)
  if (status === 401 || status === 403) return 'Il server ha rifiutato la chiave API.'
  if (status === 404) return 'Il server non ha questo percorso. L’URL di solito finisce con /v1.'
  if (status === 0 || /ECONNREFUSED|fetch failed|ENOTFOUND/i.test(text)) {
    return 'Nessun server a questo indirizzo. Per LM Studio di solito è http://127.0.0.1:1234/v1.'
  }
  if (/abort|timeout/i.test(text)) return 'Il server non risponde in tempo.'
  return text ? `Il server ha risposto con un errore (${status}): ${text}` : `Il server ha risposto con un errore (${status}).`
}

function dataUrlImmagine(raw: string): string {
  if (raw.startsWith('iVBOR')) return `data:image/png;base64,${raw}`
  if (raw.startsWith('UklGR')) return `data:image/webp;base64,${raw}`
  return `data:image/jpeg;base64,${raw}`
}

function applicaNome(call: AccCall, name: string): void {
  if (!name) return
  if (!call.name || name.startsWith(call.name)) {
    call.name = name
    return
  }
  if (!call.name.startsWith(name) && !call.name.includes(name)) call.name += name
}

function applicaArgomenti(call: AccCall, incoming: unknown): void {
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

function accumula(acc: AccCall[], incoming: unknown): void {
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
    applicaNome(call, item.function?.name || '')
    applicaArgomenti(call, item.function?.arguments)
  }
}

function messaggio(message: OllamaMessage, attesi: string[]): { riga: Record<string, unknown>; attesi: string[] } {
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
    const id = attesi[0] || 'call_1'
    return {
      attesi: attesi.slice(1),
      riga: { role: 'tool', tool_call_id: id, content: message.content || '' }
    }
  }
  if (message.role === 'user' && message.images?.length) {
    const parti: Record<string, unknown>[] = []
    if (message.content) parti.push({ type: 'text', text: testoDelTurno(message) })
    for (const raw of message.images) {
      parti.push({ type: 'image_url', image_url: { url: dataUrlImmagine(raw) } })
    }
    return { attesi, riga: { role: 'user', content: parti } }
  }
  return { attesi, riga: { role: message.role === 'assistant' ? 'assistant' : 'user', content: testoDelTurno(message) } }
}

function messaggi(system: string, messages: OllamaMessage[]): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [{ role: 'system', content: system }]
  let attesi: string[] = []
  for (const message of messages) {
    const convertito = messaggio(message, attesi)
    attesi = convertito.attesi
    out.push(convertito.riga)
  }
  return out
}

function chiamate(calls: AccCall[]): OllamaToolCall[] {
  return calls
    .filter((call) => call.name)
    .map((call, i) => ({
      id: call.id || `call_${i + 1}`,
      function: { name: call.name, arguments: call.arguments }
    }))
}

export async function openAiStatus(settings: Settings): Promise<OllamaStatus> {
  const root = radice(settings.openaiBaseUrl)
  if (!root) {
    return {
      online: false,
      models: [],
      loaded: [],
      gestisceMemoria: false,
      error: 'Manca l’indirizzo del server. Per LM Studio di solito è http://127.0.0.1:1234/v1.'
    }
  }
  try {
    const response = await fetch(`${root}/models`, {
      headers: intestazioni(settings.apiKey),
      signal: AbortSignal.timeout(8000)
    })
    if (!response.ok) {
      const text = await response.text().catch(() => '')
      return { online: false, models: [], loaded: [], gestisceMemoria: false, error: spiega(response.status, text) }
    }
    const data = (await response.json()) as { data?: { id?: string }[] }
    const models = (data.data || []).map((item) => item.id || '').filter(Boolean)
    return { online: true, models, loaded: [], gestisceMemoria: false }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { online: false, models: [], loaded: [], gestisceMemoria: false, error: spiega(0, message) }
  }
}

export async function askOpenAi(
  settings: Settings,
  model: string,
  system: string,
  user: string,
  signal: AbortSignal
): Promise<string> {
  const root = radice(settings.openaiBaseUrl)
  if (!root) return ''
  const response = await fetch(`${root}/chat/completions`, {
    method: 'POST',
    headers: intestazioni(settings.apiKey),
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

export async function streamOpenAi(
  settings: Settings,
  model: string,
  system: string,
  messages: OllamaMessage[],
  tools: ToolDef[] | null,
  handlers: StreamHandlers
): Promise<StreamResult> {
  const root = radice(settings.openaiBaseUrl)
  if (!root) {
    throw new Error('Manca l’indirizzo del server. Per LM Studio di solito è http://127.0.0.1:1234/v1.')
  }
  const body: Record<string, unknown> = {
    model,
    messages: messaggi(system, messages),
    stream: true,
    temperature: settings.temperature
  }
  if (tools?.length) body.tools = tools

  const invia = async (): Promise<Response> => {
    try {
      return await fetch(`${root}/chat/completions`, {
        method: 'POST',
        headers: intestazioni(settings.apiKey),
        body: JSON.stringify(body),
        signal: handlers.signal
      })
    } catch (error) {
      if (handlers.signal.aborted) throw error
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(spiega(0, message))
    }
  }

  let response = await invia()
  let rifiuto = response.ok ? '' : await response.text().catch(() => '')
  if (rifiutaLaCalcolatrice(tools, rifiuto)) {
    delete body.tools
    response = await invia()
    rifiuto = response.ok ? '' : await response.text().catch(() => '')
  }
  if (!response.ok || !response.body) throw new Error(spiega(response.status, rifiuto))

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let content = ''
  let thinking = ''
  const calls: AccCall[] = []
  let finito = false

  const consume = (line: string) => {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) return
    const payload = trimmed.slice(5).trim()
    if (!payload || payload === '[DONE]') {
      if (payload === '[DONE]') finito = true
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
      throw new Error(spiega(500, message))
    }
    const delta = obj.choices?.[0]?.delta
    if (!delta) return
    const thought = delta.reasoning_content || delta.reasoning || delta.thinking || ''
    if (thought) {
      thinking += thought
      handlers.onThinking(thought)
    }
    if (delta.content) {
      content += delta.content
      handlers.onContent(delta.content)
    }
    if (delta.tool_calls) accumula(calls, delta.tool_calls)
  }

  while (!finito) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r/g, '')
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''
    for (const line of lines) consume(line)
  }
  if (buffer.trim()) consume(buffer.replace(/\r/g, ''))

  return { content, thinking, toolCalls: chiamate(calls) }
}
