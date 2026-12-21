// The tool that does exact sums on a spreadsheet of the chat or of the project: the model says which
// column and which rows, Fioca reads the numbers and computes.
import { attachmentsOf } from '../../shared/attachments'
import { DOCUMENT_MAX } from '../../shared/documentParts'
import { SHEET_COLUMN_MAX } from '../../shared/limits'
import { centsText } from '../../shared/expenses'
import { recurringIn, type RecurringSpending } from '../../shared/recurring'
import { DOCUMENT_SEARCH_TOOL } from '../../shared/projectDocuments'
import {
  SHEET_OPERATIONS,
  isSheetFile,
  sheetColumns,
  sheetResults,
  type SheetFile,
  type SheetQuestion,
  type SheetResult
} from '../../shared/sheetSum'
import type { OllamaToolCall, Settings, ToolTrace } from '../../shared/types'
import { oneLine } from '../../shared/validate'
import { computerTexts } from '../language'
import type { ToolDef } from '../ollama'
import { projectDocuments } from '../projectDocuments'
import { offersDocuments } from './documentSearchCall'
import type { Live } from './live'
import { askBeforeReading } from './webChoice'

/** The operation that looks for what comes back in a bank statement. It needs no column. */
const RECURRING = 'ricorrenti'

/** The name of the function. */
export const SHEET_TOOL = 'somma_colonne'

/** The spreadsheets attached to the chat; a file sent again replaces the older one. */
export function attachedSheets(live: Live): SheetFile[] {
  const files = new Map<string, SheetFile>()
  for (const message of live.conversation.messages)
    for (const doc of message.role === 'user' ? attachmentsOf(message) : [])
      if (isSheetFile(doc.nome, doc.testo))
        files.set(doc.nome, { name: doc.nome, text: doc.testo, cut: doc.tagliato === true })
  return [...files.values()]
}

/** The spreadsheets among the project's documents, where the model may read them. */
function projectSheets(live: Live, settings: Settings): SheetFile[] {
  const id = live.conversation.quadernoId
  if (!id || !offersDocuments(live, settings)) return []
  return projectDocuments(id)
    .filter((doc) => isSheetFile(doc.name, doc.text))
    .map((doc) => ({ name: doc.name, text: doc.text, cut: doc.text.length >= DOCUMENT_MAX }))
}

/**
 * The tool for this reply, only when there is a spreadsheet to read.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns the tool, or none
 */
export function sheetToolsFor(live: Live, settings: Settings): ToolDef[] {
  const names = [...attachedSheets(live), ...projectSheets(live, settings)].map((file) => `«${file.name}»`)
  if (!names.length) return []
  return [
    {
      type: 'function',
      function: {
        name: SHEET_TOOL,
        description:
          'Conti esatti su fogli Excel o CSV, anche a gruppi: usalo invece di sommare a mente e riporta i numeri come sono. ' +
          `«${RECURRING}»: spese che tornano in un estratto conto. ` +
          `Fogli: ${[...new Set(names)].join(', ')}.`,
        parameters: {
          type: 'object',
          properties: {
            colonna: { type: 'string', description: 'Il nome della colonna, come nell’intestazione.' },
            operazione: { type: 'string', enum: [...SHEET_OPERATIONS, RECURRING] },
            contiene: {
              type: 'string',
              description: 'Solo le righe con tutte queste parole: «gasolio»; un mese è 2026-11.'
            },
            per: { type: 'string', description: 'Altra colonna: un risultato per valore (le date per mese).' },
            file: { type: 'string', description: 'Il nome del file, se ce n’è più di uno.' }
          },
          required: ['operazione']
        }
      }
    }
  ]
}

/** Whether a call is this tool. */
export const isSheetCall = (call: OllamaToolCall): boolean => call.function.name === SHEET_TOOL

/**
 * One result as the model reads it, with what was left out.
 *
 * @param result - the sheet and its number
 * @returns one line
 */
function resultLine(result: SheetResult): string {
  const where = result.sheet ? `«${result.file}», foglio «${result.sheet}»` : `«${result.file}»`
  const value = result.value === null ? 'nessun numero' : String(result.value)
  const notes = [
    `righe contate: ${result.rows}`,
    result.skipped ? `senza numero, lasciate fuori: ${result.skipped}` : '',
    result.totals ? `righe di totale lasciate fuori: ${result.totals}` : '',
    result.cut ? 'ATTENZIONE: il file è stato tagliato, il conto vale solo per la parte letta: dillo' : ''
  ]
  const groups = result.groups?.map(
    (group) => `\n- ${group.name}: ${group.value ?? 'nessun numero'} (righe: ${group.rows})`
  )
  const more = result.groupsLeft
    ? `\nAltri ${result.groupsLeft} gruppi non mostrati: non sommare solo quelli sopra.`
    : ''
  const missing = result.byMissing ? '\nLa colonna «per» non c’è in questo foglio: il risultato è uno solo.' : ''
  return `${where}: ${value} (${notes.filter(Boolean).join('; ')})${groups?.join('') ?? ''}${more}${missing}`
}

/**
 * What the model reads about the charges that come back. The card shows them: here are the facts to explain.
 *
 * @param found - what the program found, or null when no file is a statement
 * @returns the text
 */
function recurringAnswer(found: RecurringSpending | null): string {
  if (!found)
    return 'Non è un estratto conto: servono le colonne della data, della descrizione e dell’importo (o di dare e avere). Dillo all’utente.'
  if (!found.rows.length)
    return 'Nessuna spesa che torna a intervalli regolari. Per una mensile servono almeno tre addebiti: forse il periodo è troppo corto. Dillo, senza elencarne tu.'
  const lines = found.rows.map((row) => {
    const rise = row.rise ? `, aumentata da ${centsText(row.rise.from)} a ${centsText(row.rise.to)}` : ''
    const cost = row.ended ? 'non arriva più' : `${centsText(row.yearly)} euro all’anno`
    return `- ${row.name}: ogni ${row.every === 1 ? 'mese' : `${row.every} mesi`}, in media ${centsText(row.average)} euro, ultimo ${row.last}, ${cost}${rise}`
  })
  return (
    `Spese che tornano dal ${found.from} al ${found.to}, già mostrate all’utente in una scheda:\n${lines.join('\n')}\n` +
    `Totale: ${centsText(found.yearly)} euro all’anno.${found.cut ? ' ATTENZIONE: il file è stato tagliato, può mancarne qualcuna: dillo.' : ''}\n` +
    'Non ripetere l’elenco: in due o tre frasi di’ quanto fanno in un anno, cosa è aumentato e cosa conviene guardare. Non inventare altre spese.'
  )
}

/**
 * Computes the answer for one call.
 *
 * @param args - the arguments of the call, not trusted
 * @param files - the spreadsheets that may be read
 * @returns the text for the model, the question when it could be computed, and the charges that come back when asked
 */
function answerFor(
  args: Record<string, unknown>,
  files: SheetFile[]
): { answer: string; question?: SheetQuestion; recurring?: RecurringSpending } {
  if (args.operazione === RECURRING) {
    const file = oneLine(args.file, 200).toLowerCase()
    const named = files.filter(({ name }) => name.toLowerCase().includes(file))
    const found = recurringIn(named.length ? named : files)
    return { answer: recurringAnswer(found), ...(found?.rows.length && { recurring: found }) }
  }
  const operation = SHEET_OPERATIONS.find((item) => item === args.operazione)
  const column = oneLine(args.colonna, SHEET_COLUMN_MAX)
  if (!operation || !column) return { answer: `Servono colonna e operazione (${SHEET_OPERATIONS.join(', ')}).` }
  const named = oneLine(args.file, 200).toLowerCase()
  const chosen = files.filter((file) => file.name.toLowerCase().includes(named))
  const by = oneLine(args.per, SHEET_COLUMN_MAX)
  const question = { column, operation, contains: oneLine(args.contiene, SHEET_COLUMN_MAX), ...(by ? { by } : {}) }
  const results = sheetResults(chosen.length ? chosen : files, question)
  if (!results.length) return { answer: `Non c’è una colonna «${column}». Le colonne sono:\n${sheetColumns(files)}` }
  const several = results.length > 1 ? '\nSono fogli diversi: non sommarli se uno riassume l’altro.' : ''
  return { answer: results.map(resultLine).join('\n') + several, question }
}

/**
 * Runs the call, shows the step above the answer and gives the numbers to the model.
 * A sheet of the project asks first with Web on, like the search in the documents.
 *
 * @param live - the reply
 * @param call - the call of the model
 * @param settings - the settings of the reply
 * @returns false when Stop arrived, so the caller ends the reply; true to go on
 */
export async function runSheetCall(live: Live, call: OllamaToolCall, settings: Settings): Promise<boolean> {
  const attached = attachedSheets(live)
  let project = projectSheets(live, settings)
  if (project.length && live.web) {
    // The same question as for the search: it reads the same documents.
    const asked = await askBeforeReading(live, {
      ...call,
      function: { ...call.function, name: DOCUMENT_SEARCH_TOOL }
    })
    if (asked === 'stop') return false
    if (asked === 'refused') {
      project = []
      if (!attached.length) return true
      // ! One tool message per call: the refusal just written gives way to the answer on the attached files.
      live.conversation.transcript.pop()
    }
  }
  const { emit, conversation, draft } = live
  const words = computerTexts().activity
  emit({ type: 'activity', conversationId: conversation.id, text: words.maths })
  const { answer, question, recurring } = answerFor(call.function.arguments || {}, [...attached, ...project])
  const trace: ToolTrace = {
    id: `${draft.id}-sheet-${draft.traces?.length ?? 0}`,
    name: SHEET_TOOL,
    label: question
      ? words.columns([question.column, question.contains].filter(Boolean).join(', '))
      : recurring
        ? words.recurring(recurring.rows.length)
        : words.maths,
    detail: answer
  }
  if (recurring) draft.recurring = recurring
  const index = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces || []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
  // ! A sum that may read the project's documents is marked as a search in them: it never goes to an online
  // ! model. One on attached files only stays, since the model already has the file.
  const marked = project.length ? DOCUMENT_SEARCH_TOOL : SHEET_TOOL
  conversation.transcript.push({ role: 'tool', tool_name: marked, content: answer })
  return true
}
