// The tool that proposes a script: it only draws a card above the answer. Nothing runs here.
import { CODE_MAX_CHARS, CODE_TIMEOUT_MS } from '../../shared/limits'
import { CODE_TOOL, codeFromArgs } from '../../shared/codeRun'
import type { Conversation, OllamaToolCall, Settings, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'

/** The function offered together with the other tools of a chat. */
export const CODE_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: CODE_TOOL,
      description:
        'Propone un piccolo programma Python o JavaScript da eseguire sul computer dell’utente, che lo vede e decide se lanciarlo. Usala solo quando calcola, converti e calcola_data non bastano: elenchi lunghi, molte righe, testo o dati da ripulire o ordinare, dove un risultato esatto conta più di una stima. Nessuna rete, nessun file fuori da una cartella temporanea, nessuna libreria da installare (solo quelle di Python), niente input. JavaScript non ha né file né Intl né fetch: solo il linguaggio e console.log. Il risultato ti arriva con il messaggio dopo: non inventarlo.',
      parameters: {
        type: 'object',
        properties: {
          codice: {
            type: 'string',
            description: `Il programma completo, che scrive il risultato con print() in Python o console.log() in JavaScript. Al massimo ${CODE_MAX_CHARS} caratteri e ${CODE_TIMEOUT_MS / 1000} secondi di esecuzione.`
          },
          linguaggio: {
            type: 'string',
            enum: ['python', 'javascript'],
            description: 'Il linguaggio del programma. Se manca, Python.'
          }
        },
        required: ['codice']
      }
    }
  }
]

/**
 * Whether the model may propose scripts. Off to begin with. An online model never does: what a
 * script prints goes back to the model with the next message.
 *
 * @param settings - the settings
 * @returns true when the tool can be offered
 */
export function codeRunOn(settings: Settings): boolean {
  return settings.codeRunOn
}

/** Whether a call is the script tool. */
export const isCodeCall = (call: OllamaToolCall): boolean => call.function.name === CODE_TOOL

/**
 * Draws the card of the proposed script and tells the model it is waiting for a click.
 * One card per answer: a second call is refused, so the person never has two to confirm.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export function runCodeCall(call: OllamaToolCall, context: { conversation: Conversation; draft: UiMessage }): true {
  const { conversation, draft } = context
  const parsed = codeFromArgs(call.function.arguments || {})
  let answer: string
  if (draft.codeRun) answer = 'C’è già un programma in questa risposta: ne propone uno alla volta. Dillo all’utente.'
  else if ('errore' in parsed) answer = `Non riuscito: ${parsed.errore}`
  else {
    draft.codeRun = { code: parsed.code, state: 'proposed', ...(parsed.language ? { language: parsed.language } : {}) }
    answer =
      'Scheda mostrata all’utente: aspetta il suo click su «Esegui». Il programma non è ancora stato eseguito e non conosci il risultato: dillo, non inventarlo. Il risultato ti arriverà con il suo prossimo messaggio.'
  }
  conversation.transcript.push({ role: 'tool', tool_name: CODE_TOOL, content: answer })
  return true
}
