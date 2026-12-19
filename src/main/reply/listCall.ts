// The tool that proposes things for a list to tick (shopping, things to do). It only draws a card under the
// answer: the things go in with the click on «Add», as for the Calendar. The model never writes a list.
import { TICK_PROPOSAL_MAX } from '../../shared/limits'
import { LIST_TOOL, listFromArgs } from '../../shared/tickList'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'

/** The function offered in every chat written by a person, on the computer or the phone. */
export const LIST_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: LIST_TOOL,
      description:
        'Propone di aggiungere cose a una lista da spuntare che resta (la spesa, le cose da fare): l’utente le aggiunge con un clic. Usalo quando chiede di mettere qualcosa in una lista; per un promemoria con un’ora usa proponi_promemoria.',
      parameters: {
        type: 'object',
        properties: {
          lista: { type: 'string', description: 'Il nome della lista, breve (per esempio «Spesa»).' },
          cose: {
            type: 'array',
            items: { type: 'string' },
            description: `Da 1 a ${TICK_PROPOSAL_MAX} cose, poche parole ciascuna.`
          }
        },
        required: ['lista', 'cose']
      }
    }
  }
]

/** Whether a call is the list tool. */
export const isListCall = (call: OllamaToolCall): boolean => call.function.name === LIST_TOOL

/**
 * Puts the card on the answer and tells the model. One card per answer.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on
 */
export function runListCall(call: OllamaToolCall, context: { conversation: Conversation; draft: UiMessage }): true {
  const { conversation, draft } = context
  const parsed = listFromArgs(call.function.arguments || {})
  let answer: string
  if (draft.listProposal) answer = 'Non eseguito: in questa risposta c’è già una lista proposta.'
  else if ('error' in parsed) answer = `Non riuscito: ${parsed.error}`
  else {
    draft.listProposal = parsed
    answer = `Scheda mostrata: ${parsed.items.length} cose per «${parsed.list}», che l’utente aggiunge con un clic. Dillo in una frase, senza dire che sono già nella lista.`
  }
  conversation.transcript.push({ role: 'tool', tool_name: LIST_TOOL, content: answer })
  return true
}
