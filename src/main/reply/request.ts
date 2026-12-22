import { readTimes } from '../../shared/spokenTimes'
import { DOCUMENT_MAX } from '../../shared/documentParts'
import { readUnchecked } from '../../shared/answerCheck'
import { boundedText } from '../../shared/validate'
import { isAbsolute } from 'node:path'
import { ORIGINAL_PATH_MAX } from '../../shared/limits'
import { cleanPlan } from '../../shared/plan'
import { TRANSLATE_TARGETS } from '../../shared/rewrite'
import { MAX_ATTACHMENTS } from '../../shared/limits'
import type { ChatStart, Conversation, Attachment, UiMessage, ReplyVersion } from '../../shared/types'

/**
 * The provisional title of a chat, cut from its first message.
 *
 * @param text - the first message, or an attachment name
 * @returns at most 48 characters plus an ellipsis
 * @example titleFrom('  ') // 'Nuova chat'
 */
export function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return 'Nuova chat'
  return clean.length > 48 ? `${clean.slice(0, 48).trimEnd()}…` : clean
}

/**
 * Extracts the base64 payload of a photo, accepting only JPEG, PNG and WebP of a sane size.
 *
 * @param dataUrl - the `data:image/...` URL sent by the client
 * @returns the bare base64, or null if missing, malformed or too big
 */
export function photoBase64(dataUrl: string | undefined): string | null {
  if (!dataUrl) return null
  const match = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([a-z0-9+/=\s]+)$/i)
  if (!match) return null
  const raw = match[1].replace(/\s/g, '')
  if (raw.length < 32 || raw.length > 1_800_000) return null
  return raw
}

/**
 * Cleans one attached document: one-line name, no NUL characters, capped text.
 *
 * @param input - the document as received
 * @returns the safe copy, marked `tagliato` if truncated, or null if empty
 */
function cleanDocument(input: Attachment | undefined): Attachment | null {
  if (!input) return null
  const name = input.nome
    .replace(/[\r\n]/g, ' ')
    .trim()
    .slice(0, 120)
  const text = input.testo
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, DOCUMENT_MAX)
  if (!name || !text) return null
  const cut = Boolean(input.tagliato) || input.testo.trim().length > DOCUMENT_MAX
  // From the window only: what comes from the network has no path (see `chatRequest`).
  const path = boundedText(input.originalPath, ORIGINAL_PATH_MAX)
  // The marks count the characters of the text as it was: any cut would move them.
  const times = text === input.testo ? readTimes(input.times, text.length) : undefined
  return {
    nome: name,
    testo: text,
    tagliato: cut,
    ...(path && isAbsolute(path) ? { originalPath: path } : {}),
    ...(times && { times })
  }
}

/**
 * The documents of a request, cleaned. At most `MAX_ATTACHMENTS` are kept.
 *
 * @param request - may carry `documenti` or the single `documento`
 * @returns the usable documents, possibly none
 */
export function requestDocuments(request: ChatStart): Attachment[] {
  const rawItems = request.documenti?.length ? request.documenti : request.documento ? [request.documento] : []
  const out: Attachment[] = []
  for (const item of rawItems) {
    const cleaned = cleanDocument(item)
    if (cleaned) out.push(cleaned)
    if (out.length === MAX_ATTACHMENTS) break
  }
  return out
}

/**
 * Validates the earlier versions of an answer, which the client sends back on a retry.
 * Sizes are capped because they end up on disk. At most two are kept.
 *
 * @param input - the versions as received
 * @returns the safe versions, or undefined if there are none
 */
export function requestVersions(input: ReplyVersion[] | undefined): ReplyVersion[] | undefined {
  if (!Array.isArray(input)) return undefined
  const out: ReplyVersion[] = []
  for (const item of input) {
    if (!item || typeof item !== 'object') continue
    const content = String(item.content || '').slice(0, 200_000)
    const error = typeof item.error === 'string' ? item.error.slice(0, 2000) : undefined
    if (!content && !error) continue
    out.push({
      content,
      thinking: typeof item.thinking === 'string' ? item.thinking.slice(0, 100_000) : undefined,
      traces: Array.isArray(item.traces) ? item.traces.slice(0, 20) : undefined,
      plan: cleanPlan(item.plan),
      ragionato: typeof item.ragionato === 'number' && item.ragionato > 0 ? Math.round(item.ragionato) : undefined,
      error,
      modello: typeof item.modello === 'string' ? item.modello.slice(0, 120) : undefined,
      translatedTo: TRANSLATE_TARGETS.find((language) => language === item.translatedTo),
      unwritten: item.unwritten === true ? true : undefined,
      unchecked: readUnchecked(item.unchecked)
    })
    if (out.length === 2) break
  }
  return out.length ? out : undefined
}

/**
 * Finds a message by id.
 *
 * @param conversation - where to look
 * @param id - the assistant message id
 * @returns that message, or a new empty one that is not added to the chat
 */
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
