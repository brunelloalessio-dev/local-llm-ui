// The tool that draws study cards from an attached document: it only fills a card under the answer.
import { STUDY_CARDS_MAX, STUDY_TEXT_MAX } from '../../shared/limits'
import { attachmentsOf } from '../../shared/attachments'
import { STUDY_TOOL, studyFromArgs } from '../../shared/studyCards'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'

/** The function offered together with the other tools of a chat, once the person has sent a document. */
export const STUDY_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: STUDY_TOOL,
      description:
        'Prepara schede di studio, domanda e risposta, dal documento che l’utente ha allegato: Fioca gliele mostra una alla volta sotto la risposta. Usala solo quando chiede di studiare, ripassare, fare un quiz o delle schede sul documento.',
      parameters: {
        type: 'object',
        properties: {
          schede: {
            type: 'array',
            description: `Da 5 a ${STUDY_CARDS_MAX} schede sui punti più importanti, nell’ordine del documento. Solo cose scritte nel documento.`,
            items: {
              type: 'object',
              properties: {
                domanda: { type: 'string', description: `Una domanda breve, al massimo ${STUDY_TEXT_MAX} caratteri.` },
                risposta: { type: 'string', description: 'La risposta giusta, in una o due frasi.' }
              },
              required: ['domanda', 'risposta']
            }
          }
        },
        required: ['schede']
      }
    }
  }
]

/** Whether a call is the study tool. */
export const isStudyCall = (call: OllamaToolCall): boolean => call.function.name === STUDY_TOOL

/**
 * Whether the last message of the person carries a document to study.
 *
 * @param conversation - the chat
 * @returns true with at least one document on the last message
 */
export function hasDocumentToStudy(conversation: Conversation): boolean {
  const last = [...conversation.messages].reverse().find((item) => item.role === 'user')
  return Boolean(last && attachmentsOf(last).length > 0)
}

/**
 * Whether any message of the person carried a document. The study tool is offered from then on, like
 * the revision one: in a chat the tool list may only grow, or Ollama rereads the whole chat.
 *
 * @param conversation - the chat
 * @returns true once a document has been sent
 */
export function everHadDocumentToStudy(conversation: Conversation): boolean {
  return conversation.messages.some((item) => item.role === 'user' && attachmentsOf(item).length > 0)
}

/**
 * Puts the cards on the answer and tells the model. One deck per answer.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export function runStudyCall(call: OllamaToolCall, context: { conversation: Conversation; draft: UiMessage }): true {
  const { conversation, draft } = context
  let answer: string
  if (draft.studyCards) answer = 'Le schede ci sono già in questa risposta.'
  else if (!hasDocumentToStudy(conversation))
    answer =
      'Non riuscito: in quest’ultimo messaggio non c’è un documento nuovo da studiare. Chiedi all’utente di allegarlo di nuovo.'
  else {
    const parsed = studyFromArgs(call.function.arguments || {})
    if ('errore' in parsed) answer = `Non riuscito: ${parsed.errore}`
    else {
      draft.studyCards = parsed.cards
      answer = `${parsed.cards.length} schede mostrate all’utente sotto la risposta, una alla volta. Scrivi una frase per invitarlo a cominciare: non ripetere le schede.`
    }
  }
  conversation.transcript.push({ role: 'tool', tool_name: STUDY_TOOL, content: answer })
  return true
}
