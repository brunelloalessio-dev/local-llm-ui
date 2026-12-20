// The tool that lets the model look in the fixed documents of the chat's project (policies, contracts).
// It only reads: nothing changes, and the pieces found go only to a model that stays on this computer.
import { SEMANTIC_QUERY_MAX } from '../../shared/limits'
import { citedPages } from '../../shared/documentCitations'
import { DOCUMENT_SEARCH_TOOL, documentSearchAnswer, piecesAt, rankPieces } from '../../shared/projectDocuments'
import { externalService } from '../../shared/modelLocation'
import type { OllamaToolCall, Settings, ToolTrace } from '../../shared/types'
import { oneLine } from '../../shared/validate'
import type { ToolDef } from '../ollama'
import { computerTexts } from '../language'
import { withMeaning } from '../documentMeaning'
import { documentIndex, projectDocuments } from '../projectDocuments'
import type { Live } from './live'
import { canAsk } from './turnSetup'
import { askBeforeReading } from './webChoice'

const DOCUMENT_SEARCH_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: DOCUMENT_SEARCH_TOOL,
      description:
        'Cerca nei documenti fissi del progetto di questa chat (polizze, contratti, listini). Usalo quando la domanda riguarda quello che c’è scritto lì: importi, scadenze, clausole, condizioni. Restituisce i pezzi trovati con il nome del documento e la pagina.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'Poche parole chiave che compaiono nel documento, nella sua lingua (per esempio «franchigia furto»).'
          }
        },
        required: ['query']
      }
    }
  }
]

/**
 * Whether this reply may search its project's documents: a project with documents, a model that
 * stays here, and not a coding chat or a Telegram chat. Automations of the project may: it only reads.
 * ! With Web on only where a card can ask first (`canAsk`), as for the Calendar: a page read later
 * could make the model put a contract into a search.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns true when the tool is offered
 */
export function offersDocuments(live: Live, settings: Settings): boolean {
  const { conversation } = live
  if (!conversation.quadernoId || conversation.repoId || conversation.telegramId) return false
  if (externalService(settings, live.request.model, live.status?.remoti) !== null) return false
  if (live.web && !canAsk(live)) return false
  return projectDocuments(conversation.quadernoId).length > 0
}

/**
 * The tool for this reply.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns the tool, or none
 */
export function documentSearchToolsFor(live: Live, settings: Settings): ToolDef[] {
  if (!offersDocuments(live, settings) || !live.conversation.quadernoId) return []
  // The names tell the model what is there. They change only when a document is added or removed.
  const names = projectDocuments(live.conversation.quadernoId)
    .map((doc) => `«${doc.name}»`)
    .join(', ')
  return DOCUMENT_SEARCH_TOOLS.map((tool) => ({
    ...tool,
    function: { ...tool.function, description: `${tool.function.description} Documenti: ${names}.` }
  }))
}

/**
 * Whether a call is the document search.
 *
 * @param call - the call of the model
 * @returns true for `cerca_documenti`
 */
export const isDocumentSearchCall = (call: OllamaToolCall): boolean => call.function.name === DOCUMENT_SEARCH_TOOL

/**
 * Searches the project's documents, shows the step above the answer and gives the pieces found to the model.
 * With Web on it asks first on the answer, as for the Calendar.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @returns false when Stop arrived, so the caller ends the reply; true to go on
 */
export async function runDocumentSearchCall(live: Live, call: OllamaToolCall): Promise<boolean> {
  const asked = await askBeforeReading(live, call)
  if (asked !== 'run') return asked === 'refused'
  const { emit, conversation, draft } = live
  const words = computerTexts()
  const query = oneLine(call.function.arguments?.query, SEMANTIC_QUERY_MAX)
  emit({ type: 'activity', conversationId: conversation.id, text: words.projectDocuments.searching })
  // Words first; with the small model here and the numbers ready, the meaning joins them.
  const project = conversation.quadernoId
  const index = project ? documentIndex(project) : null
  const hits =
    query && project && index ? piecesAt(index, await withMeaning(project, query, rankPieces(index, query))) : []
  // The step lists each document once, with the pages the pieces come from.
  const pages = new Map<string, Set<number>>()
  for (const hit of hits) {
    const set = pages.get(hit.name) ?? new Set<number>()
    if (hit.page) set.add(hit.page)
    pages.set(hit.name, set)
  }
  const cited = citedPages(hits)
  const trace: ToolTrace = {
    id: `${draft.id}-documents-${draft.traces?.length ?? 0}`,
    name: DOCUMENT_SEARCH_TOOL,
    label: words.projectDocuments.searched(query || words.activity.emptyQuery),
    detail: hits.length
      ? [...pages]
          .map(([name, set]) => (set.size ? `${name} · p. ${[...set].sort((a, b) => a - b).join(', ')}` : name))
          .join('\n')
      : words.activity.noResults,
    ...(cited.length ? { pages: cited } : {})
  }
  const at = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: at })
  const answer = query ? documentSearchAnswer(hits) : 'Serve una query con qualche parola.'
  conversation.transcript.push({ role: 'tool', tool_name: DOCUMENT_SEARCH_TOOL, content: answer })
  return true
}
