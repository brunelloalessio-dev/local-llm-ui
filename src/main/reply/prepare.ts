import { quotesNote } from '../../shared/quotes'
import { asksVoiceReply, VOICE_REPLY_NOTE } from '../../shared/voiceReply'
import { recurringNote } from '../../shared/recurring'
import { menuNote } from '../../shared/weekMenu'
import { namedInMessage, offerableProcedures, procedureHint } from '../../shared/procedureChoice'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import { withHeldVoice } from '../storage/heldVoice'
import { withTakenBack } from '../storage/recordings'
import { documentBudget, tooLong } from '../../shared/documentParts'
import { attachmentsOf, photosOf, withAttachments, withPhotos } from '../../shared/attachments'
import { codeResultNote } from '../../shared/codeRun'
import { patchResultNote } from '../../shared/patch'
import { externalService, isCloudModel } from '../../shared/modelLocation'
import type { ChatStart, Conversation, OllamaMessage, UiMessage } from '../../shared/types'
import { procedureNote } from '../../shared/prompts'
import { shortenOldReadings } from '../../shared/oldReadings'
import { rewriteNote } from '../../shared/rewrite'
import { computerTexts } from '../language'
import { modelIsLoaded, ollamaStatus } from '../ollama'
import { timeNow } from '../prompts'
import { writingNote } from '../writing'
import { getPrompts, getSettings, saveConversation } from '../store'
import { photoBase64, requestDocuments, requestVersions, titleFrom } from './request'

/** Everything the reply needs once the user message and the empty answer are in the chat. */
export type PreparedTurn = {
  /** The user's own text, trimmed. */
  text: string
  /** The attached documents, already checked. */
  documents: ReturnType<typeof requestDocuments>
  /** What the model reads as the user's message (text and documents together). */
  forModel: string
  /** The empty assistant message the answer is written into. */
  draft: UiMessage
  /** The message in the model's context; a long document is filled in later. */
  turn: OllamaMessage
  /** True when the documents are too long to go in whole and are read in parts. */
  inParts: boolean
  /** How many characters of documents fit. */
  budget: number
  /** What a script printed, added to the message for the model; empty if nothing. */
  codeNote: string
  /** The short version of the request, used while a document is read in parts. */
  shortRequest: string
}

/**
 * Checks the message, adds the user message and the empty answer to the chat and saves it.
 *
 * @param request - the message to answer
 * @param conversation - the chat it belongs to; it is changed in place
 * @param aside - text for the model only, after the user's words (a comparison with the previous run)
 * @returns the prepared turn, or the text of the error when the message is empty
 */
export function prepareTurn(
  request: ChatStart,
  conversation: Conversation,
  aside = ''
): PreparedTurn | { error: string } {
  const text = request.text.trim()
  // Each photo must be a valid data URL; an invalid one is dropped, not the whole message.
  const sentPhotos = photosOf(request).filter((url) => photoBase64(url))
  const photos = sentPhotos.map((url) => photoBase64(url) as string)
  const documents = requestDocuments(request)
  // The instruction to rewrite goes to the model only: the chat keeps the user's own words.
  // A procedure goes the same way. Only one the computer has saved: the request carries just its id.
  // A project can start its first message with a procedure of its own, if none was chosen.
  // ! Written back to the request: the plan reads the same id later.
  if (!request.procedureId && !request.rewrite && conversation.messages.length === 0)
    request.procedureId = getSettings().quaderni.find((item) => item.id === conversation.quadernoId)?.procedureId
  const procedure = getPrompts().find((item) => item.procedure && item.id === request.procedureId)
  // What a script gave goes with the next message, once, and only to a model that stays here.
  const lastReply = [...conversation.messages].reverse().find((item) => item.role === 'assistant')
  const codeNote =
    lastReply?.codeRun && !request.rewrite && externalService(getSettings(), request.model) === null
      ? codeResultNote(lastReply.codeRun)
      : ''
  if (codeNote && lastReply?.codeRun) lastReply.codeRun = { ...lastReply.codeRun, told: true }
  const patchNote = request.rewrite ? '' : patchResultNote(lastReply?.patch)
  if (patchNote && lastReply?.patch) lastReply.patch = { ...lastReply.patch, told: true }
  // The voice note may have come with the message before: «riassumi», then «rispondi».
  const lastAsked = [...conversation.messages].reverse().find((message) => message.role === 'user')
  const attachedBefore = attachmentsOf(lastAsked)
  const voiceReply =
    request.mode === 'chat' &&
    asksVoiceReply(
      text,
      [...documents, ...attachedBefore].map(({ nome }) => nome)
    )
  // Where the model has no tool to change it, the open text would only be read for nothing.
  const beside =
    request.writingId &&
    request.mode === 'chat' &&
    !request.rewrite &&
    !conversation.automatic &&
    !conversation.temporary
      ? writingNote(conversation, request.writingId)
      : null
  const note =
    codeNote +
    patchNote +
    (request.rewrite ? rewriteNote(request.rewrite) : '') +
    (procedure ? procedureNote(conversation.automatic ? { ...procedure, notebook: false } : procedure) : '') +
    hintOf(request, conversation, text, Boolean(procedure)) +
    (request.mode === 'chat' && !request.rewrite
      ? (voiceReply ? VOICE_REPLY_NOTE : '') + quotesNote(documents) + recurringNote(documents) + menuNote(text)
      : '') +
    (beside?.note ?? '')
  const body = [text, ...documents.map((doc) => `Documento «${doc.nome}»:\n${doc.testo}`)].filter(Boolean).join('\n\n')
  const bare = body || (photos[0] ? computerTexts().computer.onYourBehalf.photo : '')
  // ! Without the note: the follow-up suggestions are drawn from the user's words, not from the old answer.
  const forModel = bare
  if (!forModel) return { error: computerTexts().errors.emptyMessage }

  conversation.mode = request.mode
  conversation.model = request.model
  conversation.webSearch = request.webSearch
  if (conversation.title === 'Nuova chat')
    conversation.title = titleFrom(text || documents[0]?.nome || computerTexts().computer.photoTitle)

  const userMessage: UiMessage = {
    id: request.userId,
    role: 'user',
    at: Date.now(),
    content: text,
    ...withPhotos(sentPhotos),
    ...withAttachments(withHeldVoice(withTakenBack(conversation.id, documents))),
    ...(procedure ? { procedure: { id: procedure.id, nome: procedure.nome } } : {}),
    ...(beside && { writing: beside.mark })
  }
  // ! A card with something already done comes back whatever answers next, even when nothing can: a new one would do it twice.
  const { bundle } = cardsOfBefore(conversation.id, request.text, sentPhotos[0])
  const draft: UiMessage = {
    id: request.assistantId,
    role: 'assistant',
    at: Date.now(),
    content: '',
    traces: [],
    modello: request.model,
    versioni: requestVersions(request.versioni),
    ...(bundle?.actions.some((action) => action.state === 'done') && { bundle }),
    ...(voiceReply && { voiceReply: true as const }),
    // The rewrite was checked on arrival: the language is one of the listed ones.
    translatedTo: request.rewrite?.kind === 'translate' ? request.rewrite.language : undefined
  }
  conversation.messages.push(userMessage, draft)
  // Only the latest photos go to the model: older ones are dropped from its context.
  for (const message of conversation.transcript) {
    if (message.images) delete message.images
  }
  // Pages read two messages ago leave only their title and address: they filled the context.
  shortenOldReadings(conversation.transcript)
  const budget = documentBudget(getSettings().numCtx, getSettings().provider === 'openai')
  const inParts = tooLong(documents, budget)
  const shortRequest = (text || computerTexts().computer.onYourBehalf.document) + note
  const extra = aside.trim()
  // A long document never goes in whole: until it has been read, only its name is there.
  const turn: OllamaMessage = {
    role: 'user',
    content:
      (inParts
        ? [shortRequest, ...documents.map((doc) => `Documento «${doc.nome}»: non ancora letto.`)].join('\n\n')
        : forModel + note) + (extra ? `\n\n${extra}` : ''),
    ora: timeNow()
  }
  if (photos.length) turn.images = photos
  conversation.transcript.push(turn)
  saveConversation(conversation)
  return { text, documents, forModel, draft, turn, inParts, budget, shortRequest, codeNote }
}

/**
 * A line pointing the model to a procedure the message names, only where the model is offered the
 * tool to open it (`canPropose` in `live.ts`: a chat typed by a person, not temporary).
 *
 * @param request - the message to answer
 * @param conversation - the chat
 * @param text - what the person wrote
 * @param chosen - the person already chose a procedure
 * @returns the line, or nothing
 */
function hintOf(request: ChatStart, conversation: Conversation, text: string, chosen: boolean): string {
  if (chosen || request.rewrite || request.mode !== 'chat' || request.unattended) return ''
  if (conversation.automatic || conversation.temporary) return ''
  const named = namedInMessage(offerableProcedures(getPrompts()), text)
  return named ? procedureHint(named) : ''
}

/**
 * Asks the model server how it is doing before the answer starts.
 *
 * @param request - the message to answer (its model is the one checked)
 * @returns the status, whether the model has to be loaded first, and an error text if the
 *   server is off or does not have the model (empty when all is well)
 */
export async function checkServer(request: ChatStart) {
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  const openai = settings.provider === 'openai'
  // An Ollama Cloud model is not loaded here: no warning about waiting for this computer.
  const coldStart =
    status.gestisceMemoria !== false &&
    !isCloudModel(request.model, status.remoti) &&
    !modelIsLoaded(status, request.model)
  let error = ''
  if (!status.online) {
    error = status.error || (openai ? computerTexts().errors.serverSilent : computerTexts().errors.ollamaOff)
  } else if (request.model && status.models.length > 0 && !status.models.includes(request.model)) {
    error = openai
      ? computerTexts().errors.modelNotOnServer(request.model)
      : computerTexts().errors.modelNotInstalled(request.model)
  }
  return { settings, status, coldStart, error }
}
