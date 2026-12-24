/**
 * What reaches an operation may come from the network. A value of the wrong shape is
 * ignored: it must not end up on disk, nor be mistaken for «reset to the start».
 *
 * ! Only the shape is checked here. Limits and corrections of values stay where they are saved.
 */
import { linguaValida } from './lingue/index'
import { VALID_TIME } from './digest'
import { isQuickShortcut } from './quickShortcut'
import { MODES, type ChatStart, type Attachment, type Mode, type Settings, type ReplyVersion } from './types'
import {
  NEWS_FEEDS_MAX,
  LOCK_MINUTES,
  ONLINE_QUERY_MAX,
  ASK_TEXT_MAX,
  PROCEDURE_ID_MAX,
  AUTO_COPY_FOLDER_MAX,
  CALENDAR_URL_MAX,
  SEARXNG_URL_MAX,
  TELEGRAM_TOKEN_MAX,
  TELEGRAM_USERS_MAX,
  MAX_ATTACHMENTS,
  MAX_PHOTOS,
  MODEL_NAME_MAX,
  AUTOMATION_PAUSE_MAX_MS,
  EXTRA_HEADERS_MAX
} from './limits'
import { receivedRewrite } from './rewrite'
import { isModelStay } from './modelStay'
import { boundedText, isObject, trimmedText } from './validate'

/** The mode, if it is one of ours. */
export function knownMode(value: unknown): Mode | undefined {
  return MODES.find((entry) => entry.id === value)?.id
}

/** True if it has the two texts a document needs. */
const isAttachment = (value: unknown): value is Attachment =>
  isObject(value) && typeof value.nome === 'string' && typeof value.testo === 'string'

/** A device on the network must not choose which file of this computer an attachment points to. */
const withoutPath = ({ originalPath: _path, ...rest }: Attachment): Attachment => rest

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
    beside: value.beside === true || undefined,
    image: typeof image === 'string' ? image : undefined,
    images: Array.isArray(value.images)
      ? value.images.filter((item) => typeof item === 'string').slice(0, MAX_PHOTOS)
      : undefined,
    documento: isAttachment(value.documento) ? withoutPath(value.documento) : undefined,
    documenti: Array.isArray(attachments)
      ? attachments.filter(isAttachment).slice(0, MAX_ATTACHMENTS).map(withoutPath)
      : undefined,
    // The rest of each version is cleaned by whoever answers.
    versioni: Array.isArray(replyVersions) ? (replyVersions.filter(isObject) as ReplyVersion[]) : undefined,
    rewrite: receivedRewrite(value.rewrite),
    writingId: boundedText(value.writingId, 80) || undefined,
    procedureId: boundedText(value.procedureId, PROCEDURE_ID_MAX) || undefined
  }
}

/** What a shortcut sent: the question, or why it cannot be asked. */
export type AskInput = { text: string } | { errore: 'vuoto' | 'lungo' }

/**
 * The question from a shortcut. Empty, missing or too long does not reach the model.
 *
 * @param value the received body
 * @returns the text, or `vuoto` / `lungo`
 */
export function receivedAsk(value: unknown): AskInput {
  if (!isObject(value)) return { errore: 'vuoto' }
  // One past the limit: that extra character is how a cut text is told from one that fit.
  const text = trimmedText(value.text, ASK_TEXT_MAX + 1)
  if (!text) return { errore: 'vuoto' }
  if (text.length > ASK_TEXT_MAX) return { errore: 'lungo' }
  return { text }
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
    return ['nome', 'nota', 'consegna', 'fonti', 'procedureId', 'model'].every(
      (field) => row[field] == null || typeof row[field] === 'string'
    )
  })

/** Every setting has its row: if a new one appears, the type check asks for it. */
const CHECKS: Record<keyof Settings, Check> = {
  ollamaUrl: isString(2000),
  searxngUrl: isString(SEARXNG_URL_MAX),
  defaultModel: isString(MODEL_NAME_MAX),
  numCtx: isNumber,
  temperature: isNumber,
  modelStay: isModelStay,
  pythonPath: isString(4096),
  maxResults: isNumber,
  deepSearch: isBoolean,
  autoSummary: isBoolean,
  think: isBoolean,
  planFirst: isBoolean,
  apriAllAvvio: isBoolean,
  quickShortcut: isQuickShortcut,
  calendarOn: isBoolean,
  calendarWriteOn: isBoolean,
  codeRunOn: isBoolean,
  filesWriteOn: isBoolean,
  remindersOn: isBoolean,
  birthdaysOn: isBoolean,
  soloMac: isBoolean,
  richiediCodice: isBoolean,
  provider: (value) => value === 'ollama' || value === 'openai',
  openaiBaseUrl: isString(2000),
  apiKey: isString(10_000),
  extraHeaders: isString(EXTRA_HEADERS_MAX),
  calendarUrl: isString(CALENDAR_URL_MAX),
  telegramOn: isBoolean,
  peers: (value) => Array.isArray(value),
  lockOn: isBoolean,
  lockMinutes: (value) => LOCK_MINUTES.some((minutes) => minutes === value),
  lockOnSleep: isBoolean,
  telegramToken: isString(TELEGRAM_TOKEN_MAX),
  telegramUsers: isString(TELEGRAM_USERS_MAX),
  telegramAutomations: isBoolean,
  waitForCharger: isBoolean,
  morningPlace: isString(ONLINE_QUERY_MAX),
  morningNews: isBoolean,
  morningFeeds: (value) => Array.isArray(value) && value.length <= NEWS_FEEDS_MAX,
  devicePermissions: isObject,
  automationsPausedUntil: (value) => isNumber(value) && (value as number) <= Date.now() + AUTOMATION_PAUSE_MAX_MS,
  retentionDays: isNumber,
  keepVoiceNotes: isBoolean,
  autoCopyFolder: isString(AUTO_COPY_FOLDER_MAX),
  digestOra: (value) => value === '' || (typeof value === 'string' && VALID_TIME.test(value)),
  nota: isString(),
  quaderni: isNotebookList,
  tagNames: isObject,
  quadernoId: isString(80),
  lingua: linguaValida,
  noteTidyAt: (value) => isNumber(value) && (value as number) > 0,
  // A client can only dismiss the notice of a restore, never write one.
  restoredFrom: (value) => value === ''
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
