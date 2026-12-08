import { DOCUMENTO_MAX } from '../../shared/documenti'
import type { ChatStart, Conversation, Documento, UiMessage, Versione } from '../../shared/types'

export function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return 'Nuova chat'
  return clean.length > 48 ? `${clean.slice(0, 48).trimEnd()}…` : clean
}

export function base64Foto(dataUrl: string | undefined): string | null {
  if (!dataUrl) return null
  const match = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([a-z0-9+/=\s]+)$/i)
  if (!match) return null
  const raw = match[1].replace(/\s/g, '')
  if (raw.length < 32 || raw.length > 1_800_000) return null
  return raw
}

function documentoPulito(input: Documento | undefined): Documento | null {
  if (!input) return null
  const nome = input.nome.replace(/[\r\n]/g, ' ').trim().slice(0, 120)
  const testo = input.testo.replace(/\u0000/g, '').trim().slice(0, DOCUMENTO_MAX)
  if (!nome || !testo) return null
  return { nome, testo, tagliato: Boolean(input.tagliato) || input.testo.trim().length > DOCUMENTO_MAX }
}

export function documentiRichiesta(request: ChatStart): Documento[] {
  const grezzi = request.documenti?.length ? request.documenti : request.documento ? [request.documento] : []
  const out: Documento[] = []
  for (const item of grezzi) {
    const pulito = documentoPulito(item)
    if (pulito) out.push(pulito)
    if (out.length === 2) break
  }
  return out
}

export function versioniRichiesta(input: Versione[] | undefined): Versione[] | undefined {
  if (!Array.isArray(input)) return undefined
  const out: Versione[] = []
  for (const item of input) {
    if (!item || typeof item !== 'object') continue
    const content = String(item.content || '').slice(0, 200_000)
    const error = typeof item.error === 'string' ? item.error.slice(0, 2000) : undefined
    if (!content && !error) continue
    out.push({
      content,
      thinking: typeof item.thinking === 'string' ? item.thinking.slice(0, 100_000) : undefined,
      traces: Array.isArray(item.traces) ? item.traces.slice(0, 20) : undefined,
      ragionato: typeof item.ragionato === 'number' && item.ragionato > 0 ? Math.round(item.ragionato) : undefined,
      error
    })
    if (out.length === 2) break
  }
  return out.length ? out : undefined
}

export function assistantMessage(conversation: Conversation, id: string): UiMessage {
  return (
    conversation.messages.find((message) => message.id === id) ?? {
      id,
      role: 'assistant',
      content: '',
      traces: []
    }
  )
}
