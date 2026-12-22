// The tool that lets the model open one of the person's procedures by itself, when a request matches it.
// It only hands back text the person wrote: nothing is run, and the steps become the plan on screen.
import {
  PROCEDURE_TOOL,
  offerableProcedures,
  procedureNamed,
  procedureToolDescription
} from '../../shared/procedureChoice'
import { procedureSteps } from '../../shared/procedureSteps'
import { procedureNote } from '../../shared/prompts'
import type { Conversation, OllamaToolCall, ToolTrace, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'
import { computerTexts } from '../language'
import { getPrompts } from '../store'
import type { Emit } from './running'

/**
 * The tool for this reply, with the procedures in its description. None when the person has no
 * procedure with a description. A message that already follows a procedure they chose still gets it,
 * so the list stays the same between messages: the call then says to follow the chosen one.
 *
 * @param conversation - the chat being answered
 * @returns the tool, or none
 */
export function procedureToolsFor(conversation: Conversation): ToolDef[] {
  // An automation follows the procedure it was given, never one picked on the way.
  if (conversation.automatic) return []
  const procedures = offerableProcedures(getPrompts())
  if (!procedures.length) return []
  return [
    {
      type: 'function',
      function: {
        name: PROCEDURE_TOOL,
        description: procedureToolDescription(procedures),
        parameters: {
          type: 'object',
          properties: { nome: { type: 'string', description: 'Il nome della procedura, come nell’elenco.' } },
          required: ['nome']
        }
      }
    }
  ]
}

/**
 * Whether a call is the procedure tool.
 *
 * @param call - the call of the model
 * @returns true for `segui_procedura`
 */
export const isProcedureCall = (call: OllamaToolCall): boolean => call.function.name === PROCEDURE_TOOL

/**
 * Hands the model the instructions of the procedure it named, shows the step above the answer and,
 * when the procedure has numbered steps and the answer no plan yet, shows them as the plan.
 *
 * @param call - the call of the model
 * @param context - where to send events, the chat and its answer
 * @returns true, so that the caller goes on with the next call
 */
export function runProcedureCall(
  call: OllamaToolCall,
  context: { emit: Emit; conversation: Conversation; draft: UiMessage }
): true {
  const { emit, conversation, draft } = context
  const words = computerTexts().activity
  const last = [...conversation.messages].reverse().find((message) => message.role === 'user')
  const procedure = procedureNamed(offerableProcedures(getPrompts()), call.function.arguments?.nome)
  let answer: string
  if (last?.procedure) answer = 'Il messaggio segue già una procedura scelta dall’utente: segui quella.'
  else if (draft.traces?.some((trace) => trace.name === PROCEDURE_TOOL))
    answer = 'Hai già aperto una procedura in questa risposta: seguila.'
  else if (!procedure) answer = 'Nessuna procedura con questo nome: rispondi come sempre.'
  else {
    // The notebook stays closed: only a procedure the person chose may write it.
    answer = procedureNote({ ...procedure, notebook: false }).trim()
    const trace: ToolTrace = {
      id: `${draft.id}-procedure`,
      name: PROCEDURE_TOOL,
      label: words.followsProcedure(procedure.nome),
      detail: procedure.description ?? ''
    }
    const index = draft.traces?.length ?? 0
    draft.traces = [...(draft.traces || []), trace]
    emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
    const steps = procedureSteps(procedure.testo)
    if (steps && !draft.plan) {
      draft.plan = { steps, done: 0, fromProcedure: true }
      emit({ type: 'plan', conversationId: conversation.id, messageId: draft.id, plan: draft.plan })
      answer += '\n\nI passi sono già il piano che l’utente vede: spuntali con passo_fatto mentre procedi.'
    }
  }
  conversation.transcript.push({ role: 'tool', tool_name: PROCEDURE_TOOL, content: answer })
  return true
}
