// The part of a reply that talks to the model: the stream, the tools and the closing.
// Split out of `writeReply` so each step stays short. The order of the events, of the saves and of
// the abort listener is the one `writeReply` used when this was still inside it.
import { compareBillsFirst } from './billsStep'
import { ownAnswer } from './ownAnswer'
import { warrantyFirst } from './warrantyStep'
import { charCount, tokensFrom } from '../../shared/context'
import { countSearchCalls } from '../../shared/deepSearch'
import { readInParts } from '../documentReader'
import { externalService } from '../../shared/modelLocation'
import { compactPages } from '../../shared/retention'
import type { ChatStart, Conversation, OllamaToolCall, Settings } from '../../shared/types'
import { streamChat, type StreamResult } from '../ollama'
import { NO_SEARCH_NOTICE, NUDGE, NUDGE_NO_WEB } from '../prompts'
import { syncNotebooks, saveConversation } from '../store'
import { type Emit, finishReply, writing } from './running'
import { progressDue, saveProgress } from './unfinished'
import { assistantMessage } from './request'
import { checkServer, type PreparedTurn } from './prepare'
import { runToolCall } from './toolCall'
import { answerRepeatedCall, forgetIfFailed } from './repeatedCall'
import { runMcpCall } from './mcpCall'
import { askBeforeReading, goOffline } from './webChoice'
import { isDelegateCall, runDelegateCall } from './delegateCall'
import { isTimerCall, runTimerCall } from './timerCall'
import { canAsk, dropCodeNoteIfOnline, cardsOffered, externalTools, runCardCall, systemOf } from './turnSetup'
import { recordFailure, recordUse } from '../usageStats'
import { errorKind, requestKind } from '../../shared/errorAdvice'
import type { UseKind } from '../../shared/usageStats'
import { isNotesCall, runNotesCall } from './notesCall'
import { photosAsText } from './photoText'
import { toolCallsFromText } from '../../shared/toolCallText'
import { isMemorySearchCall, runMemorySearchCall } from './memorySearchCall'
import { isDocumentSearchCall, offersDocuments, runDocumentSearchCall } from './documentSearchCall'
import { isSheetCall, runSheetCall } from './sheetCall'
import { isSheetDiffCall, runSheetDiffCall } from './sheetDiffCall'
import { isTextDiffCall, runTextDiffCall } from './textDiffCall'
import { isProcedureCall, runProcedureCall } from './procedureCall'
import { finishPlan, holdPlan, isPlanCall, preparePlan, runPlanCall } from './planCall'
import { choiceFromAnswerText, holdChoice, isChoiceCall, offersChoice, runChoiceCall } from './choiceCall'
import { isListCall, runListCall } from './listCall'
import { suggest } from './suggestions'
import { searchAgain } from './deepNudge'
import { writeNotesFirst } from './notesNudge'
import { mendCard } from './cardRepairStep'
import { chartFromSheet } from './sheetChartStep'
import { markUnwrittenClaim } from './unwrittenClaim'
import { markUncheckedFigures } from './uncheckedFigures'
import { finishError, aborted, markStopped } from './outcome'
import { computerTexts } from '../language'
import { recordError } from '../errorLog'
import { calendarBlock, calendarWriteOn } from './calendarCall'
import { remindersBlock } from './remindersCall'
import { withoutCalendar } from '../../shared/calendar'
import { withoutPlanText } from '../../shared/plan'
import { roundsOf, runCodingOne, setUpCoding } from './codingTurn'
import { speedOf } from '../../shared/speed'
import { startLive, type Live } from './live'
import { replyTools } from './toolList'

export type { Live } from './live'

/** What one round of the model asks the caller to do next. */
type Step = 'stop' | 'break' | 'next'

/**
 * Stops the reasoning timer and stores how many seconds it lasted.
 *
 * @param live - the reply
 * @returns nothing
 */
function endThinking(live: Live): void {
  if (!live.thinkingSince) return
  live.thoughtMs += Date.now() - live.thinkingSince
  live.thinkingSince = 0
  live.draft.ragionato = Math.max(1, Math.round(live.thoughtMs / 1000))
}

/**
 * Moves the partial answer of the current round into the model's context.
 * A half-done search round is removed: every tool call needs its result.
 * What is on screen stays in the context too, or «continue» has nothing to start from.
 *
 * @param live - the reply
 * @returns nothing
 */
function keepPartial(live: Live): void {
  endThinking(live)
  delete live.draft.toolAsk
  delete live.draft.codingAsk
  if (live.openRound !== null) live.conversation.transcript.length = live.openRound
  live.openRound = null
  const partial = live.draft.content.slice(live.roundStart)
  if (partial.trim()) live.conversation.transcript.push({ role: 'assistant', content: partial })
  live.roundStart = live.draft.content.length
}

/**
 * Listens for Stop. The listener closes the reply at once; later work must not touch the chat.
 *
 * @param live - the reply
 * @returns removes the listener
 */
function attachAbort(live: Live): () => void {
  /** Keeps the partial answer, saves and reports the interruption. */
  const interrupt = () => {
    keepPartial(live)
    markStopped(live.draft)
    compactPages(live.conversation.transcript)
    aborted(live.emit, live.conversation)
  }
  live.controller.signal.addEventListener('abort', interrupt, { once: true })
  return () => live.controller.signal.removeEventListener('abort', interrupt)
}

/**
 * The kind of request this reply answers, for the usage numbers.
 *
 * @param live - the reply
 * @returns the kind, or null for plain text
 */
function kindOfRequest(live: Live): UseKind | null {
  return requestKind(live.userTurn, {
    coding: Boolean(live.conversation.repoId),
    web: live.web,
    traces: live.draft.traces
  })
}

/**
 * Closes the reply with an error.
 *
 * @param live - the reply
 * @param message - what the user reads
 * @returns nothing
 */
function fail(live: Live, message: string): void {
  live.detach()
  recordError('modello', message)
  // * A server that cannot be reached is not the model's fault: it does not count against it.
  if (errorKind(message) !== 'offline') recordFailure(live.request.model, kindOfRequest(live))
  finishError(live.emit, live.conversation, live.draft.id, message)
}

/**
 * Tells the screen that the answer has started, then asks the server how it is.
 * On Stop during the check, returns without closing again: the listener already did.
 *
 * @param live - the reply, with the abort listener already attached
 * @returns false when the reply is already over
 */
async function openAndCheck(live: Live): Promise<boolean> {
  live.emit({ type: 'inizio', conversation: structuredClone(live.conversation), messageId: live.draft.id })
  compactPages(live.conversation.transcript)
  syncNotebooks()
  const checked = await checkServer(live.request)
  if (live.controller.signal.aborted) return false
  if (checked.error) {
    fail(live, checked.error)
    return false
  }
  live.settings = checked.settings
  live.status = checked.status
  const closedByWeb = live.web && !canAsk(live)
  live.calendar = calendarBlock(checked.settings, live.request.model, checked.status.remoti, closedByWeb)
  live.reminders = remindersBlock(checked.settings, live.request.model, checked.status.remoti, closedByWeb)
  // ! What the bot answers goes through Telegram's servers: the Mac's own apps stay closed.
  if (live.request.telegram) {
    live.calendar = 'off'
    live.reminders = 'off'
  }
  live.events = live.canPropose && calendarWriteOn(checked.settings)
  live.cards = cardsOffered(live, checked.settings, checked.status)
  dropCodeNoteIfOnline(live, checked.settings, checked.status)
  live.coldStart = checked.coldStart
  const text = live.coldStart ? computerTexts().activity.loading(live.request.model) : 'Scrivo…'
  live.emit({ type: 'activity', conversationId: live.conversation.id, text })
  live.external = await externalTools(live, checked.settings, checked.status)
  if (live.controller.signal.aborted) return false
  setUpCoding(live, checked.settings, checked.status)
  // After the activity line: building the prompt sends nothing, and a throw here is not a model error.
  live.system = systemOf(live, checked.settings, checked.status)
  return true
}

/**
 * Reads a document that does not fit in one message. Stop leaves the listener in place.
 *
 * @param live - the reply
 * @returns false when Stop arrived during the reading
 */
async function readParts(live: Live): Promise<boolean> {
  if (!live.inParts || !live.settings) return true
  const notes = await readInParts(
    live.settings,
    live.request.model,
    live.shortRequest,
    live.documents,
    live.budget,
    live.controller.signal,
    (text) => live.emit({ type: 'activity', conversationId: live.conversation.id, text })
  )
  if (live.controller.signal.aborted) return false
  live.userTurn.content = notes
  saveConversation(live.conversation)
  return true
}

/**
 * Closes the reply on a card that waits for the person: a plan waiting for a yes, or a question with buttons.
 *
 * @param live - the reply
 * @param hold - writes the line the model will find in the chat in place of the card
 * @returns `stop`
 */
function waitOnCard(live: Live, hold: () => void): Step {
  live.detach()
  hold()
  compactPages(live.conversation.transcript)
  saveConversation(live.conversation)
  finishReply(live.controller)
  live.emit({ type: 'done', conversation: live.conversation })
  return 'stop'
}

/**
 * Streams one round into the draft and emits each piece as it arrives.
 *
 * @param live - the reply
 * @returns the finished round
 */
function streamIntoDraft(live: Live): Promise<StreamResult> {
  const settings = live.settings
  if (!settings) return Promise.reject(new Error('reply not ready'))
  return streamChat(
    settings,
    live.request.model,
    live.system,
    withoutCalendar(
      live.conversation.transcript,
      externalService(settings, live.request.model, live.status?.remoti) !== null,
      computerTexts().calendar.notSent
    ),
    replyTools(live, settings),

    {
      signal: live.controller.signal,
      onContent: (delta) => appendContent(live, delta),
      onThinking: (delta) => appendThinking(live, delta)
    }
  )
}

/**
 * Adds one piece of the answer and tells the screen, unless Stop already won.
 *
 * @param live - the reply
 * @param delta - the new text
 * @returns nothing
 */
function appendContent(live: Live, delta: string): void {
  if (live.controller.signal.aborted) return
  endThinking(live)
  if (!live.draft.content) {
    live.emit({ type: 'activity', conversationId: live.conversation.id, text: 'Scrivo…' })
  }
  // * A new round after tools starts on its own paragraph, not glued to the last sentence.
  if (live.afterTools) {
    live.afterTools = false
    if (/\S$/.test(live.draft.content)) delta = `\n\n${delta.trimStart()}`
  }
  const from = live.draft.content.length
  live.draft.content += delta
  live.emit({ type: 'token', conversationId: live.conversation.id, messageId: live.draft.id, delta, da: from })
  if (progressDue()) saveProgress(live)
}

/**
 * Adds one piece of the reasoning and tells the screen, unless Stop already won.
 *
 * @param live - the reply
 * @param delta - the new text
 * @returns nothing
 */
function appendThinking(live: Live, delta: string): void {
  if (live.controller.signal.aborted) return
  live.thinkingSince ||= Date.now()
  const from = live.draft.thinking?.length ?? 0
  live.draft.thinking = `${live.draft.thinking || ''}${delta}`
  live.emit({
    type: 'thinking',
    conversationId: live.conversation.id,
    messageId: live.draft.id,
    delta,
    da: from
  })
}

/**
 * Runs one tool the model asked for: an external program, or one of Fioca's own.
 *
 * @param live - the reply
 * @param settings - the settings of this reply
 * @param call - the call
 * @returns false when Stop arrived
 */
async function runOne(live: Live, settings: Settings, call: OllamaToolCall): Promise<boolean> {
  const { emit, conversation, draft } = live
  const context = { emit, conversation, draft, settings, signal: live.controller.signal }
  if (live.canPropose && isPlanCall(call)) return runPlanCall(call, context)
  if (live.canPropose && isProcedureCall(call)) return runProcedureCall(call, context)
  if (live.canPropose && isMemorySearchCall(call)) return runMemorySearchCall(call, context)
  if (isDocumentSearchCall(call) && offersDocuments(live, settings)) return runDocumentSearchCall(live, call)
  if (!live.coding && isSheetCall(call)) return runSheetCall(live, call, settings)
  if (!live.coding && isSheetDiffCall(call)) return runSheetDiffCall(live, call)
  if (!live.coding && isTextDiffCall(call)) return runTextDiffCall(live, call)
  if (live.planOnly) {
    const content = 'Non eseguito: scrivi prima il piano e aspetta il sì.'
    conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content })
    return true
  }
  if (conversation.automatic && isNotesCall(call)) return runNotesCall(call, conversation)
  if (live.canPropose && isTimerCall(call)) return runTimerCall(call, context)
  if (live.canPropose && !live.coding && isListCall(call)) return runListCall(call, context)
  if (offersChoice(live) && isChoiceCall(call)) return runChoiceCall(live, call)
  const coding = runCodingOne(live, call)
  if (coding) return coding
  const card = runCardCall(live, call, context)
  if (card) return card
  if (live.canPropose && live.web && isDelegateCall(call))
    return runDelegateCall(call, { ...context, model: live.request.model })
  const offered = live.external.find((item) => item.name === call.function.name)
  const asking = { ...context, web: live.web, goOffline: () => goOffline(live) }
  if (offered) return !(await runMcpCall(call, offered, asking)).aborted
  const asked = await askBeforeReading(live, call)
  if (asked !== 'run') return asked === 'refused'
  const done = await runToolCall(call, {
    ...context,
    web: live.web,
    canPropose: live.canPropose,
    calendar: live.calendar,
    reminders: live.reminders,
    events: live.events
  })
  if (done.pythonBroken) live.pythonBroken = true
  return !done.aborted
}

/**
 * Runs the tools of one round, then saves. Stop in the middle leaves the round unfinished.
 *
 * @param live - the reply
 * @param result - the round that asked for the tools
 * @returns `stop` when Stop arrived, otherwise `next`
 */
async function applyTools(live: Live, result: StreamResult): Promise<Step> {
  const settings = live.settings
  if (!settings) return 'stop'
  live.openRound = live.conversation.transcript.length
  countSearchCalls(
    live.effort,
    result.toolCalls.map((call) => call.function.name)
  )
  live.conversation.transcript.push({
    role: 'assistant',
    content: result.content,
    thinking: result.thinking || undefined,
    tool_calls: result.toolCalls
  })
  for (const call of result.toolCalls) {
    if (answerRepeatedCall(live, call)) continue
    if (!(await runOne(live, settings, call))) return 'stop'
    forgetIfFailed(live, call)
  }
  live.openRound = null
  live.roundStart = live.draft.content.length
  live.afterTools = true
  if (live.planOnly && live.draft.plan) return waitOnCard(live, () => holdPlan(live.conversation, live.draft))
  if (live.draft.choice) return waitOnCard(live, () => holdChoice(live))
  saveConversation(live.conversation)
  // Only once: without the search tools the model carries on with the calculator.
  if (live.pythonBroken && live.web) {
    live.web = false
    live.conversation.transcript.push({ role: 'user', hidden: true, content: NO_SEARCH_NOTICE })
  }
  return 'next'
}

/**
 * Keeps a round that produced text, tells the screen it is done and asks for suggestions.
 *
 * @param live - the reply
 * @param result - the round
 * @returns nothing
 */
async function acceptAnswer(live: Live, result: StreamResult): Promise<void> {
  live.detach()
  if (!live.draft.paused) finishPlan(live.draft)
  live.draft.content = withoutPlanText(live.draft.content)
  // ! Stop, or a new message, while a card is asked again closes the answer at once, as the model wrote it: nothing
  // ! of this reply may be saved after the next one has started.
  let closed = false
  /** Saves the answer and tells the screen, once. */
  const close = () => {
    if (closed) return
    closed = true
    saveAnswer(live, result)
  }
  live.controller.signal.addEventListener('abort', close, { once: true })
  await mendCard(live)
  if (!closed) await chartFromSheet(live)
  live.controller.signal.removeEventListener('abort', close)
  close()
  await suggest(live.emit, live.conversation, live.draft.id, live.forModel, result.content, live.controller.signal)
}

/**
 * The end of an answer: the checks of its text, the context, the numbers, the save and the news to the screen.
 *
 * @param live - the reply
 * @param result - the round
 */
function saveAnswer(live: Live, result: StreamResult): void {
  markUnwrittenClaim(live)
  markUncheckedFigures(live)
  choiceFromAnswerText(live)
  const speed = result.timing && speedOf(result.timing.tokens, result.timing.genMs, result.timing.loadMs)
  if (speed) live.draft.speed = speed
  live.conversation.transcript.push({
    role: 'assistant',
    content: withoutPlanText(result.content),
    thinking: result.thinking || undefined,
    ...(result.reads && { tool_name: result.reads })
  })
  const fullChars = charCount(live.conversation.transcript)
  compactPages(live.conversation.transcript)
  // The shortened pages will no longer take up room at the next message.
  live.conversation.contestoToken = result.token
    ? Math.max(1, result.token - tokensFrom(fullChars - charCount(live.conversation.transcript)))
    : undefined
  if (result.ms) recordUse(live.request.model, result.ms, result.token, kindOfRequest(live))
  saveConversation(live.conversation)
  finishReply(live.controller)
  live.emit({ type: 'done', conversation: live.conversation })
}

/**
 * An empty round. After a couple, or on the last one, the reply closes with whatever is on screen.
 *
 * @param live - the reply
 * @param round - the round number, starting at 1
 * @returns `break` to close, `next` to try again
 */
function nudge(live: Live, round: number): Step {
  live.emptyReplies += 1
  if (live.emptyReplies > 2 || round === roundsOf(live)) return 'break'
  live.conversation.transcript.push({
    role: 'user',
    hidden: true,
    content: live.web ? NUDGE : NUDGE_NO_WEB
  })
  live.emit({
    type: 'activity',
    conversationId: live.conversation.id,
    text: computerTexts().activity.askingAgain
  })
  return 'next'
}

/**
 * One round: announce, stream, then tools, text or a nudge.
 *
 * @param live - the reply
 * @param round - the round number, starting at 1
 * @returns what the loop should do
 */
async function oneRound(live: Live, round: number): Promise<Step> {
  if (live.controller.signal.aborted) return 'stop'
  live.roundStart = live.draft.content.length
  if (!(live.coldStart && round === 1)) {
    live.emit({
      type: 'activity',
      conversationId: live.conversation.id,
      text: live.web && round > 1 ? computerTexts().activity.round(round, roundsOf(live)) : 'Scrivo…'
    })
  }
  const result = await streamIntoDraft(live)
  if (live.controller.signal.aborted) return 'stop'
  endThinking(live)
  // Not on the last round: there the written text stays the answer, rather than nothing at all.
  if (!result.toolCalls.length && live.settings && round < roundsOf(live)) {
    // * A small model may write the call as JSON instead of making it: it is run all the same.
    const written = toolCallsFromText(
      result.content,
      replyTools(live, live.settings).map((tool) => tool.function.name)
    )
    if (written) {
      result.toolCalls = written
      result.content = ''
      live.draft.content = live.draft.content.slice(0, live.roundStart)
    }
  }
  if (result.toolCalls.length && round < roundsOf(live)) return applyTools(live, result)
  // The model wanted more tools than the rounds allow: the person can ask to go on.
  // An automation has nobody to press it: it fails as before, and is tried again.
  if (result.toolCalls.length && !live.conversation.automatic) live.draft.paused = 'limit'
  if (result.content.trim()) {
    if (searchAgain(live, result, round) || writeNotesFirst(live, result, round)) return 'next'
    await acceptAnswer(live, result)
    return 'stop'
  }
  return nudge(live, round)
}

/**
 * Closes a reply that never got a finished sentence from the model, using the text on screen.
 *
 * @param live - the reply
 * @returns nothing
 */
async function closeFromScreen(live: Live): Promise<void> {
  const visible = assistantMessage(live.conversation, live.draft.id)
  if (!visible.content.trim() && !visible.paused) {
    fail(live, computerTexts().errors.noReply)
    return
  }
  live.detach()
  if (!visible.paused) finishPlan(visible)
  markUnwrittenClaim(live)
  markUncheckedFigures(live)
  saveConversation(live.conversation)
  finishReply(live.controller)
  live.emit({ type: 'done', conversation: live.conversation })
  await suggest(live.emit, live.conversation, live.draft.id, live.forModel, visible.content, live.controller.signal)
}

/**
 * Streams until the model writes something, runs out of rounds, or Stop arrives.
 *
 * @param live - the reply, already checked
 * @returns nothing
 */
async function answerInRounds(live: Live): Promise<void> {
  for (let round = 1; round <= roundsOf(live); round += 1) {
    const step = await oneRound(live, round)
    if (step === 'stop') return
    if (step === 'break') break
  }
  await closeFromScreen(live)
}

/**
 * Runs the model part of a reply, after `setWriting`. Events, saves and Stop stay in this order:
 * abort listener, start, server check, optional reading in parts, rounds, then close or error.
 *
 * @param emit - sends the events to the clients
 * @param request - the message to answer
 * @param controller - aborting it stops the reply
 * @param conversation - the chat
 * @param prepared - the user message and the empty answer
 * @returns nothing
 */
export async function runModelTurn(
  emit: Emit,
  request: ChatStart,
  controller: AbortController,
  conversation: Conversation,
  prepared: PreparedTurn & { tools?: boolean }
): Promise<void> {
  const live = startLive(emit, request, controller, conversation, prepared)
  live.detach = attachAbort(live)
  if (writing?.controller === controller) writing.save = () => saveProgress(live)
  const open = await openAndCheck(live)
  if (!open) return
  try {
    // ! Before a long document is read in parts for the model: a contract is read in parts by its own step.
    const own = await ownAnswer(live)
    if (live.controller.signal.aborted) return
    if (own) return await acceptAnswer(live, own)
    const read = await readParts(live)
    if (!read) return
    /** Shows a short activity line under the answer while a tool works. */
    const activity = (text: string) => live.emit({ type: 'activity', conversationId: live.conversation.id, text })
    await warrantyFirst(live)
    const photos = live.settings && (await photosAsText(live.settings, live.request.model, live.userTurn, activity))
    if (live.controller.signal.aborted) return
    if (photos) saveConversation(live.conversation)
    if (live.settings) compareBillsFirst(live, live.settings)
    preparePlan(live)
    await answerInRounds(live)
  } catch (error) {
    if (live.controller.signal.aborted) return
    keepPartial(live)
    fail(live, error instanceof Error ? error.message : String(error))
  }
}
