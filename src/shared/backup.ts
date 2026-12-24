import { attachmentsOf } from './attachments'
import { readUnchecked } from './answerCheck'
import { cleanSpeed } from './speed'
import { readChatTag, tagNamesFrom } from './chatTag'
import { cleanPlan } from './plan'
import { normalizeNotebooks } from './notebooks'
import { FEEDBACK_REASONS } from './feedback'
import { savedDecisions } from './decisions'
import { savedContinuation } from './continuation'
import type { BackupFile, Conversation, Attachment, Mode, OllamaMessage, UiMessage, ReplyVersion } from './types'
import { DOCUMENT_MAX } from './documentParts'
import { TESTI, type Testi } from './lingue/index'
import {
  BACKUP_CHATS_MAX,
  BACKUP_MESSAGES_MAX,
  BACKUP_TURNS_MAX,
  MAX_PHOTOS,
  PROMPT_NAME_MAX,
  IMAGE_URL_MAX
} from './limits'
import { recurringFrom } from './recurring'
import { sheetChartsFrom } from './sheetChart'
import { contractFrom } from './contract'
import { savedBundle } from './bundle'
import { minutesFrom } from './minutes'
import { writingOnMessageFrom } from './writing'
import { paperFrom } from './paper'
import { photoTableFrom } from './photoTable'
import { exerciseFrom } from './exercise'
import { warrantyFrom } from './warranty'
import { billsFrom } from './billsCompare'
import { studyCardsFrom, studyMissedFrom } from './studyCards'
import { choiceFrom } from './choiceQuestion'
import { readKept } from './kept'
import { listProposalFrom, readTickLists } from './tickList'
import { studyDueFrom, studyPlanFrom } from './studyReview'
import { boundedText, cutText, isObject, realDay } from './validate'

/** The modes accepted from a backup. */
const KNOWN_MODES = new Set<Mode>(['chat', 'digest', 'recap', 'analisi'])

// Against absurd files, not against real use: a backup made by Fioca must come back whole.

/** A number, or the current time when it is not one (used for dates). */
function timestamp(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : Date.now()
}

/**
 * Checks an attached document read from a backup.
 *
 * @returns The document, or undefined without a name or a text.
 */
function attachment(value: unknown): Attachment | undefined {
  if (!value || typeof value !== 'object') return undefined
  const row = value as { nome?: unknown; testo?: unknown; tagliato?: unknown }
  const name = cutText(row.nome, 120)
    .replace(/[\r\n]/g, ' ')
    .trim()
  const content = cutText(row.testo, DOCUMENT_MAX)
    .replace(/\u0000/g, '')
    .trim()
  if (!name || !content) return undefined
  return { nome: name, testo: content, tagliato: Boolean(row.tagliato) }
}

/** A positive duration in whole seconds, or undefined. */
const seconds = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined

/**
 * Checks the earlier versions of an answer.
 *
 * @returns At most two of them, or undefined if none is usable.
 */
function replyVersions(value: unknown): ReplyVersion[] | undefined {
  if (!Array.isArray(value)) return undefined
  const out: ReplyVersion[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const row = item as ReplyVersion
    const content = cutText(row.content, 200_000)
    const error = typeof row.error === 'string' ? row.error.slice(0, 2000) : undefined
    if (!content && !error) continue
    out.push({
      content,
      thinking: typeof row.thinking === 'string' ? row.thinking.slice(0, 100_000) : undefined,
      traces: Array.isArray(row.traces) ? row.traces.slice(0, 20) : undefined,
      plan: cleanPlan(row.plan),
      ragionato: seconds(row.ragionato),
      error,
      modello: typeof row.modello === 'string' ? row.modello.slice(0, 120) : undefined,
      unwritten: row.unwritten === true ? true : undefined,
      unchecked: readUnchecked(row.unchecked)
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
function uiMessage(value: unknown): UiMessage | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<UiMessage>
  if ((row.role !== 'user' && row.role !== 'assistant') || typeof row.id !== 'string' || !row.id) return null
  const image = typeof row.image === 'string' && row.image.length <= IMAGE_URL_MAX ? row.image : undefined
  const attachments = attachmentsOf({
    documento: attachment(row.documento),
    documenti: Array.isArray(row.documenti)
      ? row.documenti.map(attachment).filter((item): item is Attachment => Boolean(item))
      : undefined
  })
  return {
    id: row.id.slice(0, 80),
    role: row.role,
    at: typeof row.at === 'number' && Number.isFinite(row.at) && row.at > 0 ? Math.round(row.at) : undefined,
    content: cutText(row.content, 200_000),
    image,
    images: Array.isArray(row.images)
      ? row.images
          .filter((item): item is string => typeof item === 'string' && item.length <= IMAGE_URL_MAX)
          .slice(0, MAX_PHOTOS)
      : undefined,
    documento: attachments[0],
    documenti: attachments.length ? attachments : undefined,
    thinking: typeof row.thinking === 'string' ? row.thinking.slice(0, 100_000) : undefined,
    traces: Array.isArray(row.traces) ? row.traces.slice(0, 40) : undefined,
    plan: cleanPlan(row.plan),
    ragionato: seconds(row.ragionato),
    speed: cleanSpeed(row.speed),
    error: typeof row.error === 'string' ? row.error.slice(0, 2000) : undefined,
    paused: row.paused === 'stopped' || row.paused === 'limit' || row.paused === 'error' ? row.paused : undefined,
    seguiti: Array.isArray(row.seguiti)
      ? row.seguiti.filter((item) => typeof item === 'string').slice(0, 3)
      : undefined,
    memoria: row.memoria,
    versioni: replyVersions(row.versioni),
    modello: typeof row.modello === 'string' ? row.modello.slice(0, 120) : undefined,
    unwritten: row.role === 'assistant' && row.unwritten === true ? true : undefined,
    unchecked: row.role === 'assistant' ? readUnchecked(row.unchecked) : undefined,
    procedure: procedureOn(row.procedure),
    // Only an answer carries a vote, and only one of the two known marks.
    choice: row.role === 'assistant' ? choiceFrom(row.choice) : undefined,
    listProposal: row.role === 'assistant' ? listProposalFrom(row.listProposal) : undefined,
    studyCards: studyCardsFrom(row.studyCards),
    voiceReply: row.role === 'assistant' && row.voiceReply === true ? true : undefined,
    exercise: row.role === 'assistant' ? exerciseFrom(row.exercise) : undefined,
    warranty: row.role === 'assistant' ? warrantyFrom(row.warranty) : undefined,
    contract: row.role === 'assistant' ? contractFrom(row.contract) : undefined,
    paper: row.role === 'assistant' ? paperFrom(row.paper) : undefined,
    bundle: row.role === 'assistant' ? savedBundle(row.bundle) : undefined,
    minutes: row.role === 'assistant' ? minutesFrom(row.minutes) : undefined,
    writing: writingOnMessageFrom(row.writing),
    photoTable: row.role === 'assistant' ? photoTableFrom(row.photoTable) : undefined,
    bills: row.role === 'assistant' ? billsFrom(row.bills) : undefined,
    recurring: row.role === 'assistant' ? recurringFrom(row.recurring) : undefined,
    sheetCharts: row.role === 'assistant' ? sheetChartsFrom(row.sheetCharts) : undefined,
    studyMissed: studyMissedFrom(row.studyMissed, studyCardsFrom(row.studyCards)?.length ?? 0),
    studyDue: studyDueFrom(row.studyDue, studyCardsFrom(row.studyCards)?.length ?? 0),
    studyPlan: studyPlanFrom(row.studyPlan, studyCardsFrom(row.studyCards)?.length ?? 0),
    starred: row.starred === true ? true : undefined,
    feedback:
      row.role === 'assistant' && (row.feedback === 'good' || row.feedback === 'bad') ? row.feedback : undefined,
    feedbackReason:
      row.role === 'assistant' && row.feedback === 'bad'
        ? FEEDBACK_REASONS.find((known) => known === row.feedbackReason)
        : undefined
  }
}

/** The procedure a user message carries, if its two texts are there. */
function procedureOn(value: unknown): UiMessage['procedure'] {
  if (!isObject(value)) return undefined
  const id = boundedText(value.id, 80)
  const nome = boundedText(value.nome, PROMPT_NAME_MAX)
  return id && nome ? { id, nome } : undefined
}

/**
 * Checks a whole chat.
 *
 * @returns The chat, or null if it cannot be trusted.
 */
function conversationFrom(value: unknown): Conversation | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Partial<Conversation>
  if (typeof row.id !== 'string' || !row.id) return null
  if (!Array.isArray(row.messages) || !Array.isArray(row.transcript)) return null
  if (row.messages.length > BACKUP_MESSAGES_MAX || row.transcript.length > BACKUP_TURNS_MAX) return null
  const messages = row.messages.map(uiMessage).filter((item): item is UiMessage => item !== null)
  const transcript = row.transcript.filter((item): item is OllamaMessage => {
    return Boolean(item && typeof item === 'object' && typeof (item as OllamaMessage).role === 'string')
  })
  const mode = KNOWN_MODES.has(row.mode as Mode) ? (row.mode as Mode) : 'chat'
  return {
    id: row.id.slice(0, 80),
    title: cutText(row.title, 80).trim() || 'Chat',
    mode,
    model: cutText(row.model, 120),
    webSearch: row.webSearch !== false,
    createdAt: timestamp(row.createdAt),
    updatedAt: timestamp(row.updatedAt),
    messages,
    transcript,
    quadernoId: typeof row.quadernoId === 'string' ? row.quadernoId.slice(0, 80) : undefined,
    fissata: row.fissata === true ? true : undefined,
    pinOrder: Number.isInteger(row.pinOrder) ? Number(row.pinOrder) : undefined,
    tag: readChatTag(row.tag),
    automatic: row.automatic === true ? true : undefined,
    examDay: realDay(row.examDay) || undefined,
    automationId:
      typeof row.automationId === 'string' && row.automationId.trim()
        ? row.automationId.trim().slice(0, 80)
        : undefined,
    contestoCompatto: row.contestoCompatto === true ? true : undefined,
    decisions: savedDecisions(row.decisions),
    continuedFrom: savedContinuation(row.continuedFrom),
    digestDel: typeof row.digestDel === 'string' ? row.digestDel.slice(0, 10) : undefined,
    contestoToken: typeof row.contestoToken === 'number' && row.contestoToken > 0 ? row.contestoToken : undefined,
    // ! Only the link to the repository: what a coding chat allowed, and the record of its steps,
    // ! never come from a file. A restored chat asks again.
    repoId: boundedText(row.repoId, 80) || undefined,
    // Plan is the cautious side, so it survives a copy; the automatic commit and the level do not.
    codingPlan: row.codingPlan === true ? true : undefined
  }
}

/**
 * Reads a backup file. ! It comes from outside: nothing is used without being checked.
 *
 * @param raw The parsed JSON of the file.
 * @param texts Words of the language the errors are written in.
 * @returns The cleaned archive with `scartate`, the chats that cannot be read (to be told
 * to whoever restores it), or an error message.
 */
export function readBackup(
  raw: unknown,
  texts: Testi['errors'] = TESTI.it.errors
): { ok: true; file: BackupFile; scartate: number } | { ok: false; errore: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errore: texts.notABackup }
  }
  const body = raw as {
    lume?: unknown
    quaderni?: unknown
    quadernoId?: unknown
    conversations?: unknown
    tagNames?: unknown
    lists?: unknown
    kept?: unknown
  }
  if (body.lume !== 1 || !Array.isArray(body.conversations)) {
    return { ok: false, errore: texts.notABackup }
  }
  if (body.conversations.length > BACKUP_CHATS_MAX) return { ok: false, errore: texts.tooManyChats }
  const conversations = body.conversations.map(conversationFrom).filter((item): item is Conversation => item !== null)
  const notebooks = normalizeNotebooks({ quaderni: body.quaderni, quadernoId: body.quadernoId, nota: '' })
  return {
    ok: true,
    scartate: body.conversations.length - conversations.length,
    file: {
      lume: 1,
      esportato: Date.now(),
      quaderni: notebooks.quaderni,
      quadernoId: notebooks.quadernoId,
      conversations,
      ...(body.tagNames === undefined ? {} : { tagNames: tagNamesFrom(body.tagNames) }),
      ...(body.lists === undefined ? {} : { lists: readTickLists(body.lists) }),
      ...(body.kept === undefined ? {} : { kept: readKept(body.kept) })
    }
  }
}

/**
 * A data file (`dati.json` or one of its copies) in the shape a restore reads. Anything else is returned as it is.
 *
 * @param stored - the parsed file, already opened, not yet trusted
 * @returns the chats and projects as a backup file
 */
export function asBackup(stored: unknown): unknown {
  if (!isObject(stored) || stored.lume !== undefined || !isObject(stored.settings)) return stored
  const { quaderni, quadernoId, tagNames } = stored.settings
  return {
    lume: 1,
    esportato: Date.now(),
    quaderni,
    quadernoId,
    conversations: stored.conversations,
    // Missing in the oldest ones: then those of now stay.
    ...(tagNames === undefined ? {} : { tagNames }),
    ...(stored.lists === undefined ? {} : { lists: stored.lists }),
    ...(stored.kept === undefined ? {} : { kept: stored.kept })
  }
}
