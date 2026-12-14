// The tool that lets the model look in the person's past chats, when they ask about something said before.
// It only reads: nothing changes, and the pieces found go only to a model that stays on this computer.
import { MEMORY_SEARCH_TOOL, memorySearchAnswer, searchPastChats } from '../../shared/memorySearch'
import { oneLine } from '../../shared/validate'
import { SEMANTIC_QUERY_MAX } from '../../shared/limits'
import type { Conversation, OllamaToolCall, ToolTrace, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'
import { computerTexts } from '../language'
import { sortedConversations } from '../store'
import type { Emit } from './running'

const MEMORY_SEARCH_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: MEMORY_SEARCH_TOOL,
      description:
        'Cerca nelle chat passate dell’utente su questo computer, per parole. Usalo quando chiede di qualcosa detto o deciso prima («cosa avevamo detto di…», «ti ricordi…») e la nota su di lui non basta. Restituisce titolo, giorno e pezzi delle chat.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Poche parole chiave dell’argomento, nella lingua delle chat.' }
        },
        required: ['query']
      }
    }
  }
]

/**
 * The tool for this reply. Only with a model that stays here: old chats may hold what was read from
 * the Calendar, a repository or a file, which never goes online. Never in a coding chat.
 *
 * @param conversation - the chat being answered
 * @param here - the model of this reply stays on the computer
 * @returns the tool, or none
 */
export const memorySearchToolsFor = (conversation: Conversation, here: boolean): ToolDef[] =>
  here && !conversation.repoId ? MEMORY_SEARCH_TOOLS : []

/**
 * Whether a call is the memory search.
 *
 * @param call - the call of the model
 * @returns true for `cerca_ricordi`
 */
export const isMemorySearchCall = (call: OllamaToolCall): boolean => call.function.name === MEMORY_SEARCH_TOOL

/**
 * Looks in the past chats, shows the step above the answer and gives the pieces found to the model.
 *
 * @param call - the call of the model
 * @param context - where to send events, the chat and its answer
 * @returns true, so that the caller goes on with the next call
 */
export function runMemorySearchCall(
  call: OllamaToolCall,
  context: { emit: Emit; conversation: Conversation; draft: UiMessage }
): true {
  const { emit, conversation, draft } = context
  const words = computerTexts().activity
  const query = oneLine(call.function.arguments?.query, SEMANTIC_QUERY_MAX)
  emit({ type: 'activity', conversationId: conversation.id, text: words.searchingMemory })
  const hits = query ? searchPastChats(sortedConversations(), query, conversation.id) : []
  const day = (at: number) =>
    new Date(at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })
  const trace: ToolTrace = {
    id: `${draft.id}-memory-${draft.traces?.length ?? 0}`,
    name: MEMORY_SEARCH_TOOL,
    label: words.searchedMemory(query || words.emptyQuery),
    detail: hits.length ? hits.map((hit) => `${hit.title} · ${day(hit.updatedAt)}`).join('\n') : words.noResults
  }
  const index = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
  const answer = query ? memorySearchAnswer(hits, day) : 'Serve una query con qualche parola.'
  conversation.transcript.push({ role: 'tool', tool_name: MEMORY_SEARCH_TOOL, content: answer })
  return true
}
