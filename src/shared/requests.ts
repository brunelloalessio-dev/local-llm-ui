/**
 * What reaches an operation may come from the network. A value of the wrong shape is
 * ignored: it must not end up on disk, nor be mistaken for «reset to the start».
 *
 * ! Only the shape is checked here. Limits and corrections of values stay where they are saved.
 */
import { linguaValida } from './lingue/index'
import { MAX_PHOTOS } from './attachments'
import { VALID_TIME } from './digest'
import { MODES, type ChatStart, type Attachment, type Mode, type Settings, type ReplyVersion } from './types'

/**
 * The received text, or empty if it is not text or too long to be Fioca's.
 *
 * @param value Anything.
 * @param max Longest accepted; longer is refused, not cut.
 */
export function boundedText(value: unknown, max = 200): string {
  return typeof value === 'string' && value.length <= max ? value : ''
}

/** The mode, if it is one of ours. */
export function knownMode(value: unknown): Mode | undefined {
  return MODES.find((entry) => entry.id === value)?.id
}

/** A model name: with some servers it is the whole path of a file. */
export const MODEL_NAME_MAX = 1000

/** True for anything whose fields can be read. */
const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object'

/** True if it has the two texts a document needs. */
const isAttachment = (value: unknown): value is Attachment =>
  isObject(value) && typeof value.nome === 'string' && typeof value.testo === 'string'

/**
 * The request for an answer that came from the network.
 *
 * @param value The received body.
 * @returns The request, or null: it is not from Fioca and must not be saved, because a
 * model that is not text would crash the interface wherever that chat is opened.
 */
export function chatRequest(value: unknown): ChatStart | null {
  if (!isObject(value)) return null
  const conversationId = boundedText(value.conversationId, 80)
  const userId = boundedText(value.userId, 80)
  const assistantId = boundedText(value.assistantId, 80)
  const mode = knownMode(value.mode)
  const { text, model, image, documenti: attachments, versioni: replyVersions } = value
  if (!conversationId || !userId || !assistantId || !mode) return null
  if (typeof text !== 'string' || typeof model !== 'string' || model.length > MODEL_NAME_MAX) return null
  return {
    conversationId,
    userId,
    assistantId,
    text,
    mode,
    model,
    webSearch: value.webSearch === true,
    image: typeof image === 'string' ? image : undefined,
    images: Array.isArray(value.images)
      ? value.images.filter((item) => typeof item === 'string').slice(0, MAX_PHOTOS)
      : undefined,
    documento: isAttachment(value.documento) ? value.documento : undefined,
    documenti: Array.isArray(attachments) ? attachments.filter(isAttachment) : undefined,
    // The rest of each version is cleaned by whoever answers.
    versioni: Array.isArray(replyVersions) ? (replyVersions.filter(isObject) as ReplyVersion[]) : undefined
  }
}

/** A check on the shape of one value. */
type Check = (value: unknown) => boolean

/** Check for a string no longer than `max`. */
const isString =
  (max = Infinity): Check =>
  (value) =>
    typeof value === 'string' && value.length <= max
/** Check for a finite number. */
const isNumber: Check = (value) => Number.isFinite(value)
/** Check for a boolean. */
const isBoolean: Check = (value) => typeof value === 'boolean'

/** An unreadable project would count as deleted, file included: all of them are fine, or none. */
const isNotebookList: Check = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((row: Record<string, unknown> | null) => {
    if (!row || typeof row !== 'object' || !boundedText(row.id, 80).trim()) return false
    return ['nome', 'nota', 'consegna', 'fonti'].every((field) => row[field] == null || typeof row[field] === 'string')
  })

/** Every setting has its row: if a new one appears, the type check asks for it. */
const CHECKS: Record<keyof Settings, Check> = {
  ollamaUrl: isString(2000),
  defaultModel: isString(MODEL_NAME_MAX),
  numCtx: isNumber,
  temperature: isNumber,
  pythonPath: isString(4096),
  maxResults: isNumber,
  think: isBoolean,
  apriAllAvvio: isBoolean,
  soloMac: isBoolean,
  richiediCodice: isBoolean,
  provider: (value) => value === 'ollama' || value === 'openai',
  openaiBaseUrl: isString(2000),
  apiKey: isString(10_000),
  retentionDays: isNumber,
  digestOra: (value) => value === '' || (typeof value === 'string' && VALID_TIME.test(value)),
  nota: isString(),
  quaderni: isNotebookList,
  quadernoId: isString(80),
  lingua: linguaValida
}

/**
 * Only the settings that exist and have the right shape. The others stay as they are.
 *
 * @param body The received body.
 * @returns The settings that can be saved.
 */
export function receivedSettings(body: Record<string, unknown>): Partial<Settings> {
  const accepted = Object.fromEntries(
    Object.entries(CHECKS)
      .filter(([field, passes]) => Object.hasOwn(body, field) && passes(body[field]))
      .map(([field]) => [field, body[field]])
  ) as Partial<Settings>
  // The note goes with the projects: left alone, it would end up in the active one.
  if (body.quaderni !== undefined && !accepted.quaderni) delete accepted.nota
  return accepted
}
