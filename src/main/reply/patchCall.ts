// The tool that proposes changes to files: it only draws a card above the answer. Nothing is written here.
import { PATCH_EDITS_MAX, PATCH_FILES_MAX, PATCH_TEXT_MAX } from '../../shared/limits'
import { PATCH_TOOL, patchFromArgs, type PatchFile } from '../../shared/patch'
import type { Conversation, OllamaToolCall, Settings, UiMessage } from '../../shared/types'
import { basename } from 'node:path'
import { planChange } from '../fileChange'
import { resolveGranted } from '../fileGrants'
import type { ToolDef } from '../ollama'

/** The function offered together with the other tools of a chat. */
export const PATCH_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: PATCH_TOOL,
      description:
        'Propone modifiche a file di testo allegati nel messaggio: codice, configurazioni, file da salvare. L’utente vede le modifiche e decide se applicarle: tu non scrivi nulla. Per correggere, cambiare o riscrivere parti di un file; per una lettera o un testo da leggere usa proponi_revisione. Non per creare file nuovi.',
      parameters: {
        type: 'object',
        properties: {
          modifiche: {
            type: 'array',
            description: `Le sostituzioni, al massimo ${PATCH_FILES_MAX} file e ${PATCH_EDITS_MAX} modifiche per file.`,
            items: {
              type: 'object',
              properties: {
                file: { type: 'string', description: 'Il nome del file, come lo vedi tra gli allegati.' },
                trova: {
                  type: 'string',
                  description: `Il testo da cambiare, copiato identico dal file e abbastanza lungo da comparire una volta sola (al massimo ${PATCH_TEXT_MAX} caratteri).`
                },
                sostituisci: { type: 'string', description: 'Il testo che prende il suo posto. Può essere vuoto.' }
              },
              required: ['file', 'trova', 'sostituisci']
            }
          }
        },
        required: ['modifiche']
      }
    }
  }
]

/**
 * Whether the model may propose changes to files. Off to begin with.
 *
 * @param settings - the settings
 * @returns true when the tool can be offered
 */
export const filesWriteOn = (settings: Settings): boolean => settings.filesWriteOn

/** Whether a call is the file-changes tool. */
export const isPatchCall = (call: OllamaToolCall): boolean => call.function.name === PATCH_TOOL

/**
 * Checks the proposed edits against the files as they are now and draws the card. A problem goes
 * back to the model in the answer of the tool, so it can try again with a better text to find.
 * One card per answer.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export async function runPatchCall(
  call: OllamaToolCall,
  context: { conversation: Conversation; draft: UiMessage }
): Promise<true> {
  const { conversation, draft } = context
  const parsed = patchFromArgs(call.function.arguments || {})
  /** Returns the result of the call as the text sent back to the model. */
  const done = (content: string) => {
    conversation.transcript.push({ role: 'tool', tool_name: PATCH_TOOL, content })
    return true as const
  }
  if (draft.patch) return done('C’è già una scheda di modifiche in questa risposta: ne propone una alla volta.')
  if ('errore' in parsed) return done(`Non riuscito: ${parsed.errore}`)
  const files: PatchFile[] = []
  for (const request of parsed.requests) {
    const found = resolveGranted(conversation.id, request.file)
    if ('errore' in found) return done(`Non riuscito: ${found.errore}`)
    const planned = await planChange(found.path, [
      ...(files.find((file) => file.path === found.path)?.edits ?? []),
      ...request.edits
    ])
    if ('errore' in planned) return done(`Non riuscito: ${planned.errore}`)
    // Two names for the same file become one entry: the edits are applied together, in order.
    const same = files.find((file) => file.path === found.path)
    if (same) same.edits = [...same.edits, ...request.edits]
    else files.push({ name: basename(found.path), path: found.path, edits: request.edits })
  }
  draft.patch = { files, state: 'proposed' }
  return done(
    'Scheda mostrata all’utente: aspetta il suo click su «Applica». I file non sono ancora cambiati. Dillo in una frase.'
  )
}
