// The tool that asks a missing fact with two to four choices. It only draws a card under the answer:
// a tap sends the choice as a normal message of the person, so nothing waits on the computer.
import { CHOICE_OPTIONS_MAX, CHOICE_OPTIONS_MIN } from '../../shared/limits'
import { choiceFromText } from '../../shared/choiceFromText'
import { CHOICE_TOOL, choiceAnswer, choiceFromArgs, choiceTurn, type ChoicePlace } from '../../shared/choiceQuestion'
import type { OllamaToolCall } from '../../shared/types'
import type { ToolDef } from '../ollama'
import type { Live } from './live'

/** The function offered in every chat written by a person or by an automation. */
export const CHOICE_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: CHOICE_TOOL,
      description:
        'Per chiedere all’utente un dato che manca quando le risposte possibili sono poche: compaiono come tasti da toccare. Usalo invece di elencare le scelte nel testo. Non usarlo se puoi già rispondere.',
      parameters: {
        type: 'object',
        properties: {
          domanda: { type: 'string', description: 'La domanda, breve, nella lingua dell’utente.' },
          scelte: {
            type: 'array',
            items: { type: 'string' },
            description: `Da ${CHOICE_OPTIONS_MIN} a ${CHOICE_OPTIONS_MAX} risposte possibili, di poche parole.`
          }
        },
        required: ['domanda', 'scelte']
      }
    }
  }
]

/**
 * Whether this reply offers the question: a chat message, not a rewrite. Offered alike on the computer,
 * the phone, Telegram and in automations, so the list of a chat never changes because of it.
 * ! Not tied to `toolsAllowed`, which means «sent from the window»: the list would change with the device.
 *
 * @param live - the reply
 * @returns true when the tool is offered
 */
export const offersChoice = (live: Live): boolean => live.request.mode === 'chat' && !live.request.rewrite

/** Whether a call is the question with choices. */
export const isChoiceCall = (call: OllamaToolCall): boolean => call.function.name === CHOICE_TOOL

/**
 * Where this reply's question would be answered: buttons where a person reads the chat, a default in
 * an automation, a numbered list where only text arrives (Telegram, Shortcuts).
 *
 * @param live - the reply
 * @returns the place
 */
function placeOf(live: Live): ChoicePlace {
  if (live.conversation.automatic) return 'automation'
  return live.request.unattended ? 'text' : 'card'
}

/**
 * Puts the question on the answer and tells the model. On a card the reply then stops (`modelTurn.ts`),
 * so the model cannot answer in the person's place. Elsewhere the model goes on as the answer says.
 * One question per answer: a second one is refused.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @returns true, so that the caller goes on
 */
export function runChoiceCall(live: Live, call: OllamaToolCall): true {
  const { conversation, draft } = live
  const parsed = choiceFromArgs(call.function.arguments || {})
  let answer: string
  if (draft.choice) answer = 'Non eseguito: in questa risposta c’è già una domanda.'
  else if ('error' in parsed) answer = `Non riuscito: ${parsed.error}`
  else {
    const place = placeOf(live)
    if (place === 'card') draft.choice = parsed
    answer = choiceAnswer(place, parsed)
  }
  conversation.transcript.push({ role: 'tool', tool_name: CHOICE_TOOL, content: answer })
  return true
}

/**
 * The line the chat keeps for the model once the reply stops on the card, so the next message reads
 * as the answer to the question.
 *
 * @param live - the reply, with its question on the answer
 */
export function holdChoice(live: Live): void {
  if (live.draft.choice)
    live.conversation.transcript.push({ role: 'assistant', content: choiceTurn(live.draft.choice) })
}

/**
 * For a model that writes its question as text with a list of answers instead of calling the tool: the
 * question and the list leave the answer and become the card. Only where buttons are shown, and never
 * when the answer already has a question. The transcript keeps the model's own words, so the next
 * message reads as the answer to them.
 *
 * @param live - the reply, once its text is complete
 */
export function choiceFromAnswerText(live: Live): void {
  const { draft } = live
  if (draft.choice || !offersChoice(live) || placeOf(live) !== 'card') return
  const found = choiceFromText(draft.content)
  if (!found) return
  draft.choice = found.choice
  draft.content = found.rest
}
