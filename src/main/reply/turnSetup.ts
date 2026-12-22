// What a reply decides before the model starts: the system prompt, where the cards can ask, and the external tools.
import { repoNotes } from '../coding/repos'
import { externalService } from '../../shared/modelLocation'
import { notebookNote, notebookOf } from '../../shared/notebooks'
import type { Conversation, OllamaStatus, OllamaToolCall, Settings, UiMessage } from '../../shared/types'
import { systemPrompt } from '../prompts'
import { offeredTools, type OfferedTool } from '../mcp/offer'
import type { Live } from './modelTurn'
import type { ToolDef } from '../ollama'
import { CODE_TOOLS, codeRunOn, isCodeCall, runCodeCall } from './codeCall'
import { REVISION_TOOLS, everHadTextToRevise, isRevisionCall, runRevisionCall } from './revisionCall'
import { STUDY_TOOLS, everHadDocumentToStudy, isStudyCall, runStudyCall } from './studyCall'
import { codingPrompt } from './codingTurn'
import { PDF_HINT, PDF_TOOLS, everHadPdf, isPdfCall, runPdfCall } from './pdfCall'
import { PATCH_TOOLS, filesWriteOn, isPatchCall, runPatchCall } from './patchCall'

/**
 * The instructions for this reply. They depend on server, model, Web and the external programs
 * offered, never on the time or on counters: Ollama would reread the whole chat at every message.
 *
 * @param live - the reply, with settings already known
 * @param settings - the settings just read
 * @param status - how the server is doing
 * @returns the system prompt
 */
export function systemOf(live: Live, settings: Settings, status: OllamaStatus): string {
  const notebook = notebookOf(settings, live.conversation.quadernoId)
  return (
    systemPrompt(
      live.request.mode,
      live.request.webSearch,
      notebook ? notebook.nota : notebookNote(settings, live.conversation.quadernoId),
      notebook?.consegna,
      notebook?.fonti,
      externalService(settings, live.request.model, status.remoti) !== null,
      live.canPropose,
      live.external.length > 0,
      settings.deepSearch
    ) +
    codingNote(live) +
    // * It comes with the tool, from the first PDF or photo on: the same moment in which the tool list grows, so the
    // chat is read again once and not twice.
    (live.cards?.pdf ? `\n\n${PDF_HINT}` : '')
  )
}

/**
 * The Coding lines of the system prompt, only when the chat belongs to a repository that is open.
 *
 * @param live - the reply
 * @returns the lines with a blank line before them, or nothing
 */
const codingNote = (live: Live): string =>
  live.coding
    ? `\n\n${codingPrompt(live.coding.repo.name, live.conversation.codingPlan, repoNotes(live.coding.repo))}`
    : ''

/**
 * Whether this reply can stop on a card: a chat message written in the computer's window, the only
 * place where the buttons work. Without it, what needs a question stays closed with Web on.
 *
 * @param live - the reply
 */
export function canAsk(live: Live): boolean {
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
export async function externalTools(live: Live, settings: Settings, status: OllamaStatus): Promise<OfferedTool[]> {
  const here = externalService(settings, live.request.model, status.remoti) === null
  return canAsk(live) && here ? offeredTools(live.controller.signal) : []
}

/**
 * Which cards the model may draw in this reply. Both only where the buttons work. A script also
 * only with a model that stays here, because what it prints goes back to the model.
 *
 * @param live - the reply
 * @param settings - the settings just read
 * @param status - how the server is doing
 * @returns the cards offered
 */
export function cardsOffered(live: Live, settings: Settings, status: OllamaStatus): Live['cards'] {
  const ask = canAsk(live)
  return {
    // With Web on a page with hidden orders could get a script proposed, and its output goes back to a model that searches.
    code:
      ask && !live.web && codeRunOn(settings) && externalService(settings, live.request.model, status.remoti) === null,
    patch: ask && filesWriteOn(settings),
    // ! Both tools are in the prompt: once a text or document was sent in the chat they stay offered, whatever the
    // last message says, or Ollama rereads the whole chat at every attachment (9.7 s against 0.25, 17/12/2026).
    // Called with nothing new to work on they answer so, and draw no card. A «Rewrite» of an answer has neither
    // tool, so its list is shorter than the chat's: accepted, it is a one-off request that costs one reread.
    revision: live.canPropose && !live.request.rewrite && everHadTextToRevise(live.conversation),
    // Like the two below, from the first PDF on; only in the window, which alone reads and saves files.
    pdf: ask && !live.coding && everHadPdf(live.conversation),
    study: live.canPropose && !live.request.rewrite && everHadDocumentToStudy(live.conversation)
  }
}

/**
 * The functions of the cards offered in this reply.
 *
 * @param live - the reply
 * @returns the definitions to hand to the model
 */
export function cardTools(live: Live): ToolDef[] {
  return [
    ...(live.cards.code ? CODE_TOOLS : []),
    ...(live.cards.patch ? PATCH_TOOLS : []),
    ...(live.cards.revision ? REVISION_TOOLS : []),
    ...(live.cards.study ? STUDY_TOOLS : []),
    ...(live.cards.pdf ? PDF_TOOLS : [])
  ]
}

/**
 * Runs a call that only draws a card, if it is one that was offered.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns what the call gives back, or null if the call is not a card's
 */
export function runCardCall(
  live: Live,
  call: OllamaToolCall,
  context: { conversation: Conversation; draft: UiMessage }
): Promise<boolean> | null {
  if (live.cards.code && isCodeCall(call)) return Promise.resolve(runCodeCall(call, context))
  if (live.cards.patch && isPatchCall(call)) return runPatchCall(call, context)
  if (live.cards.revision && isRevisionCall(call)) return Promise.resolve(runRevisionCall(call, context))
  if (live.cards.study && isStudyCall(call)) return Promise.resolve(runStudyCall(call, context))
  if (live.cards.pdf && isPdfCall(call)) return runPdfCall(call, context)
  return null
}

/**
 * Takes out of the message what a script printed if this chat's model turns out to be online (only
 * the server knows the names of some cloud models): that output must stay on the computer.
 *
 * @param live - the reply
 * @param settings - the settings just read
 * @param status - how the server is doing
 */
export function dropCodeNoteIfOnline(live: Live, settings: Settings, status: OllamaStatus): void {
  if (live.codeNote && externalService(settings, live.request.model, status.remoti) !== null)
    live.userTurn.content = live.userTurn.content.replace(live.codeNote, '')
}
