// The shared state of one reply while the model works, and how it starts.
import type { ChatStart, Conversation, OllamaStatus, Settings } from '../../shared/types'
import type { CalendarBlock } from '../../shared/calendar'
import type { SearchEffort } from '../../shared/deepSearch'
import type { OfferedTool } from '../mcp/offer'
import type { CodingContext } from '../coding/steps'
import type { Emit } from './running'
import type { PreparedTurn } from './prepare'

/**
 * The reply while the model is working. The fields change in place: the abort listener and the
 * rounds share this one object, so a Stop sees the same partial answer the stream is writing.
 */
export type Live = {
  emit: Emit
  request: ChatStart
  controller: AbortController
  conversation: Conversation
  draft: PreparedTurn['draft']
  forModel: string
  documents: PreparedTurn['documents']
  /** The user message in the model's context. A long document fills it in later. */
  userTurn: PreparedTurn['turn']
  codeNote: string
  inParts: boolean
  budget: number
  shortRequest: string
  /** Where the current round starts in the text on screen. */
  roundStart: number
  /** Tools just ran: the next text starts a new paragraph. */
  afterTools?: boolean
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
  /** Which cards the model may draw in this reply: a script to run, changes to files. */
  cards: { code: boolean; patch: boolean; revision: boolean; study: boolean; pdf: boolean }
  /** The plan comes first: nothing else runs until the person says yes. */
  planOnly: boolean
  pythonBroken: boolean
  /** The tool calls already made in this answer, by name and arguments: a second identical one is not run. */
  calls: Set<string>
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
  /** The repository of a coding chat and what may happen in it, or null in an ordinary chat. */
  coding: Pick<CodingContext, 'repo' | 'fromWindow' | 'canChange' | 'plan'> | null
  /**
   * Id of the last coding step when this reply started, or empty when the log was empty.
   * Later steps belong to this turn. An index would miss them once the log is already at its cap.
   */
  logAnchor: string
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
export function startLive(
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
    codeNote: prepared.codeNote,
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
    // A temporary chat leaves nothing behind: no memory, automation, plan or timer cards either.
    canPropose: request.mode === 'chat' && !conversation.automatic && !request.unattended && !conversation.temporary,
    calendar: 'off',
    reminders: 'off',
    events: false,
    cards: { code: false, patch: false, revision: false, study: false, pdf: false },
    planOnly: false,
    pythonBroken: false,
    calls: new Set(),
    toolsAllowed: Boolean(prepared.tools),
    external: [],
    emptyReplies: 0,
    effort: { searches: 0, pages: 0, nudges: 0 },
    coldStart: false,
    settings: null,
    status: null,
    system: '',
    coding: null,
    logAnchor: conversation.codingLog?.at(-1)?.id ?? '',
    detach: () => undefined
  }
}
