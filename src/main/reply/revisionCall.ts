// The tool that proposes a revised text: it only draws a card above the answer and fills the panel.
import { REVISION_CHARS_MAX } from '../../shared/limits'
import { attachmentsOf } from '../../shared/attachments'
import { REVISION_TOOL, revisionFromArgs } from '../../shared/revision'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'
import { isText } from '../../shared/validate'
import { proposeWriting } from '../writing'

/** The function offered together with the other tools of a chat. */
export const REVISION_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: REVISION_TOOL,
      description:
        'Mostra all’utente, in un pannello accanto alla chat, la tua versione rivista di un testo suo da leggere (lettera, mail, articolo) allegato o incollato, con le differenze una per una: lui accetta o rifiuta ogni modifica. Per correggere, riscrivere, accorciare o rendere più formale. Per codice o file da salvare usa proponi_modifiche; non per rispondere a domande sul testo.',
      parameters: {
        type: 'object',
        properties: {
          testo: {
            type: 'string',
            description: `Il testo rivisto per intero (non solo le parti cambiate), al massimo ${REVISION_CHARS_MAX} caratteri. Cambia solo quello che serve alla richiesta e lascia il resto identico.`
          }
        },
        required: ['testo']
      }
    }
  }
]

/** Whether a call is the revision tool. */
export const isRevisionCall = (call: OllamaToolCall): boolean => call.function.name === REVISION_TOOL

/** Shortest message that counts as a pasted text, in characters. */
const PASTED_MIN = 120

/**
 * The last thing the person gave to work on: the documents of their last message, else the message
 * itself when it is long enough to be a pasted text.
 *
 * @param conversation - the chat
 * @returns the name and the text, or null when there is nothing to revise
 */
export function textToRevise(conversation: Conversation): { name: string; text: string; cut: boolean } | null {
  const last = [...conversation.messages].reverse().find((item) => item.role === 'user')
  if (!last) return null
  const documents = attachmentsOf(last)
  if (documents.length) {
    const [first] = documents
    return { name: first.nome, text: first.testo, cut: Boolean(first.tagliato) }
  }
  return last.content.length >= PASTED_MIN ? { name: '', text: last.content, cut: false } : null
}

/**
 * Whether any message of the person, not only the last, carried a text to work on. The revision tool is
 * offered from then on: the tool list is part of the prompt, and one that comes and goes makes Ollama reread the whole chat.
 *
 * @param conversation - the chat
 * @returns true once a document or a long pasted message has been sent
 */
export function everHadTextToRevise(conversation: Conversation): boolean {
  return conversation.messages.some(
    (item) =>
      item.role === 'user' &&
      (attachmentsOf(item).length > 0 || item.content.length >= PASTED_MIN || item.writing !== undefined)
  )
}

/**
 * Compares the revised text with the original, fills the card and tells the model.
 * One card per answer.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export function runRevisionCall(call: OllamaToolCall, context: { conversation: Conversation; draft: UiMessage }): true {
  const { conversation, draft } = context
  const source = textToRevise(conversation)
  // The text open beside the chat comes first: a document sent with it is what to write it from.
  const beside = [...conversation.messages].reverse().find((item) => item.role === 'user')?.writing
  let answer: string
  if (beside) {
    const made = draft.writing
      ? 'C’è già una proposta in questa risposta'
      : proposeWriting(conversation, beside.id, call.function.arguments?.testo)
    if (!isText(made)) draft.writing = made
    answer = isText(made)
      ? `Non riuscito: ${made}.`
      : 'Modifiche mostrate all’utente nel testo aperto, da accettare una per una. Scrivi una frase su cosa hai proposto: non ripetere il testo.'
  } else if (draft.revision) answer = 'C’è già una revisione in questa risposta: ne propone una alla volta.'
  else if (!source)
    answer =
      'Non riuscito: in quest’ultimo messaggio non c’è un testo nuovo da rivedere. Chiedi all’utente di allegarlo o incollarlo di nuovo.'
  else if (source.cut)
    answer = 'Non riuscito: il documento è troppo lungo e non è stato letto per intero. Dillo all’utente.'
  else {
    const parsed = revisionFromArgs(call.function.arguments || {}, source.text, source.name)
    if ('errore' in parsed) answer = `Non riuscito: ${parsed.errore}`
    else {
      draft.revision = parsed.revision
      answer =
        'Revisione mostrata all’utente nel pannello accanto alla chat, con le modifiche una per una. Scrivi una frase su cosa hai cambiato: non ripetere il testo.'
    }
  }
  conversation.transcript.push({ role: 'tool', tool_name: REVISION_TOOL, content: answer })
  return true
}
