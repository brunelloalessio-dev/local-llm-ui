// The tool that compares two texts attached to the chat (two Word files, two PDFs, two versions of a
// contract): Fioca finds the sentences that entered, left or changed and writes the table, the model only
// shows it. It reads files already in the message, so nothing leaves the computer.
import { attachmentsOf } from '../../shared/attachments'
import { isSheetFile, type SheetFile } from '../../shared/sheetSum'
import { diffTexts, textDiffTable } from '../../shared/textDiff'
import type { OllamaToolCall, ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import type { ToolDef } from '../ollama'
import type { Live } from './live'
import { pickFiles } from './sheetDiffCall'

/** The name of the function. */
export const TEXT_DIFF_TOOL = 'confronta_testi'

/** The documents attached to the chat that are not spreadsheets; a file sent again replaces the older one. */
function attachedTexts(live: Live): SheetFile[] {
  const files = new Map<string, SheetFile>()
  for (const message of live.conversation.messages)
    for (const doc of message.role === 'user' ? attachmentsOf(message) : [])
      if (!isSheetFile(doc.nome, doc.testo))
        files.set(doc.nome, { name: doc.nome, text: doc.testo, cut: doc.tagliato === true })
  return [...files.values()]
}

/**
 * The tool for this reply, only when two documents are attached to the chat.
 *
 * @param live - the reply
 * @returns the tool, or none
 */
export function textDiffToolsFor(live: Live): ToolDef[] {
  const files = attachedTexts(live)
  if (files.length < 2) return []
  return [
    {
      type: 'function',
      function: {
        name: TEXT_DIFF_TOOL,
        description:
          'Quando chiedono cosa è cambiato tra due documenti allegati (Word, PDF, testi): ' +
          'dà frasi entrate, uscite e cambiate in una tabella da mostrare così com’è, senza confrontarli a mente. ' +
          `Documenti: ${files.map((file) => `«${file.name}»`).join(', ')}.`,
        parameters: {
          type: 'object',
          properties: {
            prima: { type: 'string', description: 'Il nome del file più vecchio.' },
            dopo: { type: 'string', description: 'Il nome del file più nuovo.' }
          },
          required: []
        }
      }
    }
  ]
}

/** Whether a call is this tool. */
export const isTextDiffCall = (call: OllamaToolCall): boolean => call.function.name === TEXT_DIFF_TOOL

/**
 * Compares the two documents, shows the step above the answer and gives the table to the model.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @returns true, so that the caller goes on
 */
export function runTextDiffCall(live: Live, call: OllamaToolCall): true {
  const { emit, conversation, draft } = live
  const words = computerTexts().activity
  const files = attachedTexts(live)
  const picked = pickFiles(call.function.arguments || {}, files)
  let answer = 'ask' in picked ? picked.ask : ''
  if ('pair' in picked) {
    const [first, second] = picked.pair
    const cut =
      first.cut || second.cut
        ? '\nATTENZIONE: un file è stato tagliato, il confronto vale solo per la parte letta: dillo.'
        : ''
    answer = `Prima: «${first.name}», dopo: «${second.name}». Mostra la tabella com’è:\n${textDiffTable(diffTexts(first.text, second.text))}${cut}`
  }
  const trace: ToolTrace = {
    id: `${draft.id}-textdiff-${draft.traces?.length ?? 0}`,
    name: TEXT_DIFF_TOOL,
    label: words.comparedTexts,
    detail: answer
  }
  const index = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
  conversation.transcript.push({ role: 'tool', tool_name: TEXT_DIFF_TOOL, content: answer })
  return true
}
