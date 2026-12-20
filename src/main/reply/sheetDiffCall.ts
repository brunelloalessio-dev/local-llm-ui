// The tool that compares two spreadsheets attached to the chat: Fioca finds the changed cells and writes
// the table, the model only shows it. It reads files already in the message, so nothing leaves the computer.
import { diffSheets, diffTable } from '../../shared/sheetDiff'
import type { SheetFile } from '../../shared/sheetSum'
import type { OllamaToolCall, ToolTrace } from '../../shared/types'
import { oneLine } from '../../shared/validate'
import { computerTexts } from '../language'
import type { ToolDef } from '../ollama'
import type { Live } from './live'
import { attachedSheets } from './sheetCall'

/** The name of the function. */
export const SHEET_DIFF_TOOL = 'confronta_fogli'

/**
 * The tool for this reply, only when two spreadsheets are attached to the chat.
 *
 * @param live - the reply
 * @returns the tool, or none
 */
export function sheetDiffToolsFor(live: Live): ToolDef[] {
  const files = attachedSheets(live)
  if (files.length < 2) return []
  return [
    {
      type: 'function',
      function: {
        name: SHEET_DIFF_TOOL,
        description:
          'Quando chiedono cosa è cambiato tra due fogli (Excel o CSV) allegati: ' +
          'dà le celle cambiate in una tabella da mostrare così com’è, senza confrontarli a mente. ' +
          `Fogli: ${files.map((file) => `«${file.name}»`).join(', ')}.`,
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
export const isSheetDiffCall = (call: OllamaToolCall): boolean => call.function.name === SHEET_DIFF_TOOL

/**
 * The two files a call means: the ones named, else the last two attached.
 *
 * @param args - the arguments of the call, not trusted
 * @param files - the spreadsheets of the chat
 * @returns the two files, or what is missing
 */
export function pickFiles(
  args: Record<string, unknown>,
  files: SheetFile[]
): { pair: [SheetFile, SheetFile] } | { ask: string } {
  const named = (value: unknown) => {
    const text = oneLine(value, 200).toLowerCase()
    // The same name first: «gennaio» must not pick «gennaio-bis» only because it comes first.
    return text
      ? (files.find((file) => file.name.toLowerCase() === text) ??
          files.find((file) => file.name.toLowerCase().includes(text)))
      : undefined
  }
  const first = named(args.prima)
  const second = named(args.dopo)
  if (first && second && first !== second) return { pair: [first, second] }
  if (files.length === 2) return { pair: [files[0], files[1]] }
  return {
    ask: `Quale confronto? Dimmi i nomi di due file: ${files.map((file) => `«${file.name}»`).join(', ')}.`
  }
}

/**
 * Compares the two files, shows the step above the answer and gives the table to the model.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @returns true, so that the caller goes on
 */
export function runSheetDiffCall(live: Live, call: OllamaToolCall): true {
  const { emit, conversation, draft } = live
  const words = computerTexts().activity
  const files = attachedSheets(live)
  const picked = pickFiles(call.function.arguments || {}, files)
  let answer = 'ask' in picked ? picked.ask : ''
  if ('pair' in picked) {
    const [first, second] = picked.pair
    const cut =
      first.cut || second.cut
        ? '\nATTENZIONE: un file è stato tagliato, il confronto vale solo per la parte letta: dillo.'
        : ''
    answer = `Prima: «${first.name}», dopo: «${second.name}». Mostra la tabella com’è:\n${diffTable(diffSheets(first, second))}${cut}`
  }
  const trace: ToolTrace = {
    id: `${draft.id}-diff-${draft.traces?.length ?? 0}`,
    name: SHEET_DIFF_TOOL,
    label: words.compared,
    detail: answer
  }
  const index = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
  conversation.transcript.push({ role: 'tool', tool_name: SHEET_DIFF_TOOL, content: answer })
  return true
}
