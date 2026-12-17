// The tool that sets a timer: it only starts the wait and draws a card above the answer.
import { TIMER_MAX_MINUTES, TIMER_MIN_MINUTES, TIMER_TEXT_MAX } from '../../shared/limits'
import { TIMER_TOOL, timerFromArgs } from '../../shared/timer'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'
import { armTimer, canSetTimer } from '../timers'

/** The function offered together with the other tools of a chat. */
export const TIMER_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: TIMER_TOOL,
      description:
        'Imposta un timer: tra i minuti indicati la stessa chat riceve un messaggio e arriva una notifica. Per «ricordamelo tra mezz’ora», «avvisami tra 10 minuti». Solo per durate brevi, entro poche ore. Per «domani», un giorno o un’ora precisa usa proponi_promemoria o proponi_evento; se non ci sono, usa il timer e di’ a che ora suonerà.',
      parameters: {
        type: 'object',
        properties: {
          minuti: {
            type: 'integer',
            description: `Tra quanti minuti, da ${TIMER_MIN_MINUTES} a ${TIMER_MAX_MINUTES}.`
          },
          testo: {
            type: 'string',
            description: `Di cosa ricordarsi, breve, nella lingua della richiesta (al massimo ${TIMER_TEXT_MAX} caratteri). Può mancare.`
          }
        },
        required: ['minuti']
      }
    }
  }
]

/** Whether a call is the timer tool. */
export const isTimerCall = (call: OllamaToolCall): boolean => call.function.name === TIMER_TOOL

/**
 * Sets the timer of the answer being written and tells the model it is running.
 * One timer per answer: a second call is refused, so the card is always the one that counts.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export function runTimerCall(call: OllamaToolCall, context: { conversation: Conversation; draft: UiMessage }): true {
  const { conversation, draft } = context
  const parsed = timerFromArgs(call.function.arguments || {}, Date.now())
  let answer: string
  if (draft.timer) answer = 'C’è già un timer in questa risposta: ne imposta uno alla volta. Dillo all’utente.'
  else if (!('timer' in parsed)) answer = `Non riuscito: ${parsed.errore}`
  else if (!canSetTimer()) answer = 'Ci sono già troppi timer in corso: dillo all’utente, non è stato impostato.'
  else {
    draft.timer = parsed.timer
    // The answer is saved when it ends; the wait starts now, and a ring before that is held back by `isWriting`.
    armTimer(conversation.id, draft.id, parsed.timer.dueAt)
    answer = 'Timer avviato: la persona lo vede sotto la risposta e a scadenza riceve un messaggio. Dillo in una frase.'
  }
  conversation.transcript.push({ role: 'tool', tool_name: TIMER_TOOL, content: answer })
  return true
}
