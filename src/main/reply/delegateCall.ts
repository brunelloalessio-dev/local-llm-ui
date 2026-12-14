// The tool that hands a research task to a helper: the helper works in a context of its own
// (search and page reading only) and the chat receives just its summary.
import { pageChars } from '../../shared/documentParts'
import { DELEGATE_MAX_PAGES, DELEGATE_MAX_ROUNDS } from '../../shared/limits'
import { DELEGATE_TOOL, delegationFromArgs, delegationSummary } from '../../shared/delegation'
import type { Conversation, OllamaMessage, OllamaToolCall, Settings, ToolTrace, UiMessage } from '../../shared/types'
import { streamChat, toolsFor, type ToolDef } from '../ollama'
import { computerTexts } from '../language'
import { recordError } from '../errorLog'
import { runTool, type ToolPayload } from '../tools'
import { DELEGATE_SYSTEM } from '../prompts'
import { traceFrom } from './traces'
import type { Emit } from './running'

/** The function offered together with the other tools of a chat that has Web on. */
export const DELEGATE_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: DELEGATE_TOOL,
      description:
        'Affida a un aiuto una ricerca lunga che richiede di aprire più pagine (confronti, rassegne, approfondimenti): l’aiuto cerca e legge in un contesto a parte e restituisce solo un riassunto con le fonti. Per una domanda semplice usa direttamente web_search.',
      parameters: {
        type: 'object',
        properties: {
          compito: {
            type: 'string',
            description: 'Cosa deve scoprire, completo e autonomo: l’aiuto non vede la chat.'
          }
        },
        required: ['compito']
      }
    }
  }
]

/** Whether a call is the delegation tool. */
export const isDelegateCall = (call: OllamaToolCall): boolean => call.function.name === DELEGATE_TOOL

/** What a delegation needs from the reply that asked for it. */
export type DelegateContext = {
  emit: Emit
  conversation: Conversation
  /** The answer being written: the helper's steps are added to its traces. */
  draft: UiMessage
  settings: Settings
  signal: AbortSignal
  /** The model that answers the chat is the one the helper uses too: Ollama must not reload. */
  model: string
}

/**
 * Runs one search or reading for the helper and shows it above the answer.
 *
 * @param call - the call the helper wrote
 * @param context - the reply
 * @param pages - how many pages were already read
 * @returns what goes back to the helper, or null if Stop arrived
 */
async function helperStep(call: OllamaToolCall, context: DelegateContext, pages: number): Promise<string | null> {
  const { settings, signal } = context
  const args = call.function.arguments || {}
  const name = call.function.name
  let payload: ToolPayload
  if (name !== 'web_search' && name !== 'fetch_page') {
    payload = { error: computerTexts().errors.unknownTool(name) }
  } else if (name === 'fetch_page' && pages >= DELEGATE_MAX_PAGES) {
    payload = { error: `Hai già letto ${DELEGATE_MAX_PAGES} pagine: scrivi il riassunto.` }
  } else {
    try {
      const limit = pageChars(settings.numCtx, settings.provider === 'openai')
      payload = await runTool(settings.pythonPath, name, args, settings.maxResults, signal, limit, settings.searxngUrl)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      payload = { error: message }
      recordError('ricerca', message)
    }
    if (signal.aborted) return null
    addTrace(context, traceFrom(name, args, payload))
  }
  return JSON.stringify(payload)
}

/**
 * Puts a step above the answer. It is not added to the model's context: only the summary is.
 *
 * @param context - the reply
 * @param trace - the step
 */
function addTrace(context: DelegateContext, trace: ToolTrace): void {
  const { emit, conversation, draft } = context
  const index = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
}

/**
 * Lets the helper work until it writes its summary or runs out of rounds.
 *
 * @param task - what to find out
 * @param context - the reply
 * @returns the summary, or null if Stop arrived
 */
async function helperLoop(task: string, context: DelegateContext): Promise<string | null> {
  const { settings, signal, model } = context
  const messages: OllamaMessage[] = [{ role: 'user', content: task }]
  const tools = toolsFor(settings.maxResults, true).filter((tool) =>
    ['web_search', 'fetch_page'].includes(tool.function.name)
  )
  let pages = 0
  let last = ''
  for (let round = 1; round <= DELEGATE_MAX_ROUNDS; round += 1) {
    const handlers = { signal, onContent: () => undefined, onThinking: () => undefined }
    // On the last round no tools: the helper has to answer with what it has.
    const result = await streamChat(
      settings,
      model,
      DELEGATE_SYSTEM,
      messages,
      round < DELEGATE_MAX_ROUNDS ? tools : null,
      handlers
    )
    if (signal.aborted) return null
    last = result.content.trim() || last
    if (!result.toolCalls.length) break
    messages.push({ role: 'assistant', content: result.content, tool_calls: result.toolCalls })
    for (const call of result.toolCalls) {
      const answer = await helperStep(call, context, pages)
      if (answer === null) return null
      if (call.function.name === 'fetch_page') pages += 1
      messages.push({ role: 'tool', tool_name: call.function.name, content: answer })
    }
  }
  return last
}

/**
 * Runs the delegation and puts the summary in the model's context.
 *
 * @param call - the call of the model
 * @param context - the reply
 * @returns false when Stop arrived
 */
export async function runDelegateCall(call: OllamaToolCall, context: DelegateContext): Promise<boolean> {
  const { emit, conversation, signal } = context
  const parsed = delegationFromArgs(call.function.arguments || {})
  let answer: string
  if ('errore' in parsed) answer = `Non riuscito: ${parsed.errore}`
  else {
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.delegating })
    let summary: string | null
    try {
      summary = await helperLoop(parsed.task, context)
    } catch (error) {
      if (signal.aborted) return false
      const message = error instanceof Error ? error.message : String(error)
      recordError('modello', message)
      summary = ''
    }
    if (summary === null || signal.aborted) return false
    const text = delegationSummary(summary)
    answer = text || 'L’aiuto non ha trovato niente di utile: dillo alla persona o cerca da solo.'
    addTrace(context, {
      id: crypto.randomUUID(),
      name: 'delega',
      label: computerTexts().activity.delegated,
      detail: `${parsed.task}\n\n${text}`.trim(),
      failed: !text || undefined
    })
  }
  conversation.transcript.push({ role: 'tool', tool_name: DELEGATE_TOOL, content: answer })
  return true
}
