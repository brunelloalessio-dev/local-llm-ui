// The tool that lets an automation keep notes from one run to the next.
import { NOTES_TOOL, notesFromArgs } from '../../shared/automationNotes'
import { AUTOMATION_NOTES_MAX } from '../../shared/limits'
import type { Conversation, OllamaToolCall } from '../../shared/types'
import type { ToolDef } from '../ollama'
import { getPrompts, recordNotes, recordProcedureNotes } from '../store'

/** The function offered in the chats an automation writes. */
export const NOTES_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: NOTES_TOOL,
      description:
        'Riscrive il taccuino di questa automazione: ciò che vuoi ritrovare la prossima volta. Passa il testo intero, non solo la novità.',
      parameters: {
        type: 'object',
        properties: {
          testo: {
            type: 'string',
            description: `Il taccuino intero, breve, a righe (al massimo ${AUTOMATION_NOTES_MAX} caratteri).`
          }
        },
        required: ['testo']
      }
    }
  }
]

/**
 * The notes tool for a chat, only in the chats an automation writes (never one typed by hand).
 *
 * @param conversation - the chat being answered
 * @returns the tool, or none
 */
export const notesToolsFor = (conversation: Conversation): ToolDef[] =>
  // Only while the run itself is being written: one request from the person, so later messages never get it.
  (conversation.automatic &&
    conversation.automationId &&
    conversation.messages.filter((m) => m.role === 'user').length <= 1) ||
  notebookProcedure(conversation)
    ? NOTES_TOOLS
    : []

/**
 * The id of the procedure with a notebook that the last message of the person asked for.
 * Only that message: a later one without the procedure has no notebook to write.
 *
 * @param conversation - the chat being answered
 * @returns the procedure id, or null
 */
function notebookProcedure(conversation: Conversation): string | null {
  // An automation has its own notebook: the one of a procedure it follows stays closed.
  if (conversation.automatic) return null
  const last = [...conversation.messages].reverse().find((message) => message.role === 'user')
  const id = last?.procedure?.id
  return id && getPrompts().some((item) => item.id === id && item.procedure && item.notebook) ? id : null
}

/**
 * Whether a call is the notes tool.
 *
 * @param call - the call of the model
 * @returns true for `aggiorna_taccuino`
 */
export const isNotesCall = (call: OllamaToolCall): boolean => call.function.name === NOTES_TOOL

/**
 * Saves the notes the model wrote into the automation of this chat.
 *
 * @param call - the call of the model
 * @param conversation - the chat of the run
 * @returns true, so that the caller goes on with the next call
 */
export function runNotesCall(call: OllamaToolCall, conversation: Conversation): true {
  const parsed = notesFromArgs(call.function.arguments || {})
  let answer: string
  if (!('notes' in parsed)) answer = `Non riuscito: ${parsed.errore}`
  else {
    const procedureId = notebookProcedure(conversation)
    const saved = procedureId
      ? recordProcedureNotes(procedureId, parsed.notes)
      : conversation.automationId
        ? recordNotes(conversation.automationId, parsed.notes)
        : false
    answer = saved ? 'Taccuino aggiornato. Non serve dirlo.' : 'Non riuscito: questo taccuino non esiste più.'
  }
  conversation.transcript.push({ role: 'tool', tool_name: NOTES_TOOL, content: answer })
  return true
}
