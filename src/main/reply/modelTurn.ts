// The part of a reply that talks to the model: the stream, the tools and the closing.
// Split out of `writeReply` so each step stays short. The order of the events, of the saves and of
// the abort listener is the one `writeReply` used when this was still inside it.
import { charCount, tokensFrom } from '../../shared/context'
import { countSearchCalls, type SearchEffort } from '../../shared/deepSearch'
import { readInParts } from '../documentReader'
import { externalService } from '../../shared/modelLocation'
import { compactPages } from '../../shared/retention'
import { notebookNote, notebookOf } from '../../shared/notebooks'
import {
  LIMITS,
  type ChatStart,
  type Conversation,
  type OllamaStatus,
  type OllamaToolCall,
  type Settings
} from '../../shared/types'
import { streamChat, toolsFor, type StreamResult } from '../ollama'
import { NO_SEARCH_NOTICE, NUDGE, NUDGE_NO_WEB, systemPrompt } from '../prompts'
import { syncNotebooks, saveConversation } from '../store'
import { type Emit, finishReply } from './running'
import { assistantMessage } from './request'
import { checkServer, type PreparedTurn } from './prepare'
import { runToolCall } from './toolCall'
import { runMcpCall } from './mcpCall'
import { askBeforeReading, goOffline } from './webChoice'
import { DELEGATE_TOOLS, isDelegateCall, runDelegateCall } from './delegateCall'
import { TIMER_TOOLS, isTimerCall, runTimerCall } from './timerCall'
import { recordUse } from '../usageStats'
import { notesToolsFor, isNotesCall, runNotesCall } from './notesCall'
import { PLAN_TOOLS, finishPlan, holdPlan, isPlanCall, preparePlan, runPlanCall } from './planCall'
import { offeredTools, type OfferedTool } from '../mcp/offer'
import { suggest } from './suggestions'
import { searchAgain } from './deepNudge'
import { finishError, aborted, markStopped } from './outcome'
import { computerTexts } from '../language'
import { recordError } from '../errorLog'
import { calendarBlock, calendarWriteOn } from './calendarCall'
import { remindersBlock } from './remindersCall'
import { withoutCalendar, type CalendarBlock } from '../../shared/calendar'
import { withoutPlanText } from '../../shared/plan'

/** What one round of the model asks the caller to do next. */
type Step = 'stop' | 'break' | 'next'

/**
 * The reply while the model is working. The fields change in place: the abort listener and the
 * rounds share this one object, so a Stop sees the same partial answer the stream is writing.
 */
type Live = {
  emit: Emit
  request: ChatStart
  controller: AbortController
  conversation: Conversation
  draft: PreparedTurn['draft']
  forModel: string
  documents: PreparedTurn['documents']
  /** The user message in the model's context. A long document fills it in later. */
  userTurn: PreparedTurn['turn']
  inParts: boolean
  budget: number
  shortRequest: string
  /** Where the current round starts in the text on screen. */
  roundStart: number
  /** Where an unfinished search round starts in the model's context. */
  openRound: number | null
  thinkingSince: number
  thoughtMs: number
  web: boolean
  canPropose: boolean
  /** Why the Calendar is closed in this reply, or null when the model may read it. Known once the server is checked. */
  calendar: CalendarBlock | null
  /** Why the Reminders app is closed for this reply, or null when the model may read it. */
  reminders: CalendarBlock | null
  /** The model may propose an event for the Calendar in this reply. */
  events: boolean
  /** The plan comes first: nothing else runs until the person says yes. */
  planOnly: boolean
  pythonBroken: boolean
  /** The window sent this message: external programs may be used. */
  toolsAllowed: boolean
  /** The external functions offered in this reply. */
  external: OfferedTool[]
  emptyReplies: number
  /** Searches and pages so far: a deep search sends the model back if they are too few. */
  effort: SearchEffort
  coldStart: boolean
  settings: Settings | null
  status: OllamaStatus | null
  system: string
  /** Removes the abort listener. A no-op until the listener is attached. */
  detach: () => void
}

/**
 * Builds the shared state of one reply. Nothing is sent yet: `setWriting` has already run.
 *
 * @param emit - sends the events to the clients
 * @param request - the message to answer
 * @param controller - aborting it stops the reply
 * @param conversation - the chat, already holding the user message and the empty answer
 * @param prepared - those two messages and the documents
 * @returns the state the rounds share
 */
function startLive(
  emit: Emit,
  request: ChatStart,
  controller: AbortController,
  conversation: Conversation,
  prepared: PreparedTurn & { tools?: boolean }
): Live {
  return {
    emit,
    request,
    controller,
    conversation,
    draft: prepared.draft,
    forModel: prepared.forModel,
    documents: prepared.documents,
    userTurn: prepared.turn,
    inParts: prepared.inParts,
    budget: prepared.budget,
    shortRequest: prepared.shortRequest,
    roundStart: 0,
    openRound: null,
    thinkingSince: 0,
    thoughtMs: 0,
    // ! A rewrite works on the answer it is given: no search tool, so that answer cannot end up in a query.
    web: request.webSearch && !request.rewrite,
    // A chat written by an automation must not create more of them.
    canPropose: request.mode === 'chat' && !conversation.automatic && !request.unattended,
    calendar: 'off',
    reminders: 'off',
    events: false,
    planOnly: false,
    pythonBroken: false,
    toolsAllowed: Boolean(prepared.tools),
    external: [],
    emptyReplies: 0,
    effort: { searches: 0, pages: 0, nudges: 0 },
    coldStart: false,
    settings: null,
    status: null,
    system: '',
    detach: () => undefined
  }
}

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
 * Closes the reply with an error.
 *
 * @param live - the reply
 * @param message - what the user reads
 * @returns nothing
 */
function fail(live: Live, message: string): void {
  live.detach()
  recordError('modello', message)
  finishError(live.emit, live.conversation, live.draft.id, message)
}

/**
 * The instructions for this reply. They depend on server, model, Web and the external programs
 * offered, never on the time or on counters: Ollama would reread the whole chat at every message.
 *
 * @param live - the reply, with settings already known
 * @param settings - the settings just read
 * @param status - how the server is doing
 * @returns the system prompt
 */
function systemOf(live: Live, settings: Settings, status: OllamaStatus): string {
  const notebook = notebookOf(settings, live.conversation.quadernoId)
  return systemPrompt(
    live.request.mode,
    live.request.webSearch,
    notebook ? notebook.nota : notebookNote(settings, live.conversation.quadernoId),
    notebook?.consegna,
    notebook?.fonti,
    externalService(settings, live.request.model, status.remoti) !== null,
    live.canPropose,
    live.external.length > 0,
    settings.deepSearch
  )
}

/**
 * Whether this reply can stop on a card: a chat message written in the computer's window, the only
 * place where the buttons work. Without it, what needs a question stays closed with Web on.
 *
 * @param live - the reply
 */
function canAsk(live: Live): boolean {
  const { request, conversation } = live
  return live.toolsAllowed && request.mode === 'chat' && !request.rewrite && !conversation.automatic
}

/**
 * The external functions for this reply. None with a model that is not kept here, in automations
 * or from another device. With web search each call asks first: see `runMcpCall`.
 *
 * @param live - the reply
 * @param settings - the settings just read
 * @param status - how the server is doing
 * @returns the functions switched on
 */
async function externalTools(live: Live, settings: Settings, status: OllamaStatus): Promise<OfferedTool[]> {
  const here = externalService(settings, live.request.model, status.remoti) === null
  return canAsk(live) && here ? offeredTools(live.controller.signal) : []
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
  live.events = live.canPropose && calendarWriteOn(checked.settings)
  live.coldStart = checked.coldStart
  const text = live.coldStart ? computerTexts().activity.loading(live.request.model) : 'Scrivo…'
  live.emit({ type: 'activity', conversationId: live.conversation.id, text })
  live.external = await externalTools(live, checked.settings, checked.status)
  if (live.controller.signal.aborted) return false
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
 * Closes the reply on a plan that waits for a yes.
 *
 * @param live - the reply
 * @returns `stop`
 */
function proposePlan(live: Live): Step {
  live.detach()
  holdPlan(live.conversation, live.draft)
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
    [
      ...toolsFor(
        settings.maxResults,
        live.web,
        live.canPropose,
        live.calendar === null,
        live.events,
        live.reminders === null,
        process.platform === 'darwin' && live.events
      ),
      ...live.external.map((offered) => offered.def),
      ...notesToolsFor(live.conversation),
      // The helper only reads the web: with Web off, or in a rewrite, there is nothing to hand over.
      ...(live.canPropose ? [...PLAN_TOOLS, ...TIMER_TOOLS, ...(live.web ? DELEGATE_TOOLS : [])] : [])
    ],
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
  const from = live.draft.content.length
  live.draft.content += delta
  live.emit({ type: 'token', conversationId: live.conversation.id, messageId: live.draft.id, delta, da: from })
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
  if (live.planOnly) {
    const content = 'Non eseguito: scrivi prima il piano e aspetta il sì.'
    conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content })
    return true
  }
  if (conversation.automatic && isNotesCall(call)) return runNotesCall(call, conversation)
  if (live.canPropose && isTimerCall(call)) return runTimerCall(call, context)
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
    if (!(await runOne(live, settings, call))) return 'stop'
  }
  live.openRound = null
  live.roundStart = live.draft.content.length
  if (live.planOnly && live.draft.plan) return proposePlan(live)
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
  live.conversation.transcript.push({
    role: 'assistant',
    content: withoutPlanText(result.content),
    thinking: result.thinking || undefined
  })
  const fullChars = charCount(live.conversation.transcript)
  compactPages(live.conversation.transcript)
  // The shortened pages will no longer take up room at the next message.
  live.conversation.contestoToken = result.token
    ? Math.max(1, result.token - tokensFrom(fullChars - charCount(live.conversation.transcript)))
    : undefined
  if (result.ms) recordUse(live.request.model, result.ms, result.token)
  saveConversation(live.conversation)
  finishReply(live.controller)
  live.emit({ type: 'done', conversation: live.conversation })
  await suggest(live.emit, live.conversation, live.draft.id, live.forModel, result.content, live.controller.signal)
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
  if (live.emptyReplies > 2 || round === LIMITS.maxRounds) return 'break'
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
      text: live.web && round > 1 ? computerTexts().activity.round(round, LIMITS.maxRounds) : 'Scrivo…'
    })
  }
  const result = await streamIntoDraft(live)
  if (live.controller.signal.aborted) return 'stop'
  endThinking(live)
  if (result.toolCalls.length && round < LIMITS.maxRounds) return applyTools(live, result)
  // The model wanted more tools than the rounds allow: the person can ask to go on.
  // An automation has nobody to press it: it fails as before, and is tried again.
  if (result.toolCalls.length && !live.conversation.automatic) live.draft.paused = 'limit'
  if (result.content.trim()) {
    if (searchAgain(live, result, round)) return 'next'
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
  for (let round = 1; round <= LIMITS.maxRounds; round += 1) {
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
  const open = await openAndCheck(live)
  if (!open) return
  try {
    const read = await readParts(live)
    if (!read) return
    preparePlan(live)
    await answerInRounds(live)
  } catch (error) {
    if (live.controller.signal.aborted) return
    keepPartial(live)
    fail(live, error instanceof Error ? error.message : String(error))
  }
}
