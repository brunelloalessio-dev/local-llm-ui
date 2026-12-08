import { documentiDi } from './allegati'
import { normalizzaQuaderni } from './quaderni'
import type { ArchivioFile, Conversation, Documento, Mode, OllamaMessage, UiMessage, Versione } from './types'
import { DOCUMENTO_MAX } from './documenti'

/** The modes accepted from a backup. */
const MODI = new Set<Mode>(['chat', 'digest', 'recap', 'analisi'])

// Against absurd files, not against real use: a backup made by Fioca must come back whole.
const CHAT_MAX = 5000
const MESSAGGI_MAX = 10_000
const TURNI_MAX = 40_000

/** A string cut to `max`; '' for anything that is not text. */
function testo(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

/** A number, or the current time when it is not one (used for dates). */
function numero(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : Date.now()
}

/**
 * Checks an attached document read from a backup.
 *
 * @returns The document, or undefined without a name or a text.
 */
function documento(value: unknown): Documento | undefined {
  if (!value || typeof value !== 'object') return undefined
  const row = value as { nome?: unknown; testo?: unknown; tagliato?: unknown }
  const nome = testo(row.nome, 120).replace(/[\r\n]/g, ' ').trim()
  const corpo = testo(row.testo, DOCUMENTO_MAX).replace(/\u0000/g, '').trim()
  if (!nome || !corpo) return undefined
  return { nome, testo: corpo, tagliato: Boolean(row.tagliato) }
}

/** A positive duration in whole seconds, or undefined. */
const secondi = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined

/**
 * Checks the earlier versions of an answer.
 *
 * @returns At most two of them, or undefined if none is usable.
 */
function versioni(value: unknown): Versione[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out: Versione[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const row = item as Versione
    const content = testo(row.content, 200_000)
    const error = typeof row.error === 'string' ? row.error.slice(0, 2000) : undefined
    if (!content && !error) continue
    out.push({
      content,
      thinking: typeof row.thinking === 'string' ? row.thinking.slice(0, 100_000) : undefined,
      traces: Array.isArray(row.traces) ? row.traces.slice(0, 20) : undefined,
      ragionato: secondi(row.ragionato),
      error
    })
    if (out.length === 2) break
  }
  return out.length ? out : undefined
}

/**
 * Checks a message of the chat.
 *
 * @returns The message with only known fields, or null without an id or a valid role.
 */
function messaggio(value: unknown): UiMessage | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<UiMessage>
  if ((row.role !== 'user' && row.role !== 'assistant') || typeof row.id !== 'string' || !row.id) return null
  const image = typeof row.image === 'string' && row.image.length <= 2_000_000 ? row.image : undefined
  const documenti = documentiDi({
    documento: documento(row.documento),
    documenti: Array.isArray(row.documenti) ? row.documenti.map(documento).filter((item): item is Documento => Boolean(item)) : undefined
  })
  return {
    id: row.id.slice(0, 80),
    role: row.role,
    content: testo(row.content, 200_000),
    image,
    documento: documenti[0],
    documenti: documenti.length ? documenti : undefined,
    thinking: typeof row.thinking === 'string' ? row.thinking.slice(0, 100_000) : undefined,
    traces: Array.isArray(row.traces) ? row.traces.slice(0, 40) : undefined,
    ragionato: secondi(row.ragionato),
    error: typeof row.error === 'string' ? row.error.slice(0, 2000) : undefined,
    seguiti: Array.isArray(row.seguiti) ? row.seguiti.filter((item) => typeof item === 'string').slice(0, 3) : undefined,
    memoria: row.memoria,
    versioni: versioni(row.versioni)
  }
}

/**
 * Checks a whole chat.
 *
 * @returns The chat, or null if it cannot be trusted.
 */
function conversazione(value: unknown): Conversation | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Conversation>
  if (typeof row.id !== 'string' || !row.id) return null
  if (!Array.isArray(row.messages) || !Array.isArray(row.transcript)) return null
  if (row.messages.length > MESSAGGI_MAX || row.transcript.length > TURNI_MAX) return null
  const messages = row.messages.map(messaggio).filter((item): item is UiMessage => item !== null)
  const transcript = row.transcript.filter((item): item is OllamaMessage => {
    return Boolean(item && typeof item === 'object' && typeof (item as OllamaMessage).role === 'string')
  })
  const mode = MODI.has(row.mode as Mode) ? (row.mode as Mode) : 'chat'
  return {
    id: row.id.slice(0, 80),
    title: testo(row.title, 80).trim() || 'Chat',
    mode,
    model: testo(row.model, 120),
    webSearch: row.webSearch !== false,
    createdAt: numero(row.createdAt),
    updatedAt: numero(row.updatedAt),
    messages,
    transcript,
    quadernoId: typeof row.quadernoId === 'string' ? row.quadernoId.slice(0, 80) : undefined,
    fissata: row.fissata === true ? true : undefined,
    contestoCompatto: row.contestoCompatto === true ? true : undefined,
    digestDel: typeof row.digestDel === 'string' ? row.digestDel.slice(0, 10) : undefined,
    contestoToken: typeof row.contestoToken === 'number' && row.contestoToken > 0 ? row.contestoToken : undefined
  }
}

/**
 * Reads a backup file. ! It comes from outside: nothing is used without being checked.
 *
 * @param raw The parsed JSON of the file.
 * @returns The cleaned archive with `scartate`, the chats that cannot be read (to be told
 * to whoever restores it), or an error message in Italian.
 */
export function leggiCopia(raw: unknown): { ok: true; file: ArchivioFile; scartate: number } | { ok: false; errore: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errore: 'Questo file non è una copia di Fioca.' }
  }
  const body = raw as { lume?: unknown; quaderni?: unknown; quadernoId?: unknown; conversations?: unknown }
  if (body.lume !== 1 || !Array.isArray(body.conversations)) {
    return { ok: false, errore: 'Questo file non è una copia di Fioca.' }
  }
  if (body.conversations.length > CHAT_MAX) return { ok: false, errore: 'La copia ha troppe chat.' }
  const conversations = body.conversations.map(conversazione).filter((item): item is Conversation => item !== null)
  const quaderni = normalizzaQuaderni({ quaderni: body.quaderni, quadernoId: body.quadernoId, nota: '' })
  return {
    ok: true,
    scartate: body.conversations.length - conversations.length,
    file: {
      lume: 1,
      esportato: Date.now(),
      quaderni: quaderni.quaderni,
      quadernoId: quaderni.quadernoId,
      conversations
    }
  }
}
