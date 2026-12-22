// The tool that works on the attached PDFs: it opens them and draws a card under the answer. Nothing is saved here.
import { attachmentsOf } from '../../shared/attachments'
import { PDF_OPERATIONS, PDF_TOOL, pdfCard, pdfRequest, pickSources, type PdfOpened } from '../../shared/pdfCard'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import { isText } from '../../shared/validate'
import type { ToolDef } from '../ollama'
import { readOriginal } from '../originals'
import { inspectInThread } from '../pdfRunner'

/** The function offered in the window, from the first attached PDF on. */
export const PDF_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: PDF_TOOL,
      description:
        'Prepara un PDF nuovo da quelli allegati: unisci (più PDF in uno), estrai (tiene solo alcune pagine), ruota, dividi (in più file), compila (scrive nei campi di un modulo). ' +
        'L’utente vede le pagine e lo salva lui con un clic; l’originale non cambia. Per compila chiamala SUBITO, senza campi: risponde con i nomi dei campi del modulo, poi richiamala con i valori. Non chiedere i nomi dei campi all’utente. Non per leggere o riassumere un PDF.',
      parameters: {
        type: 'object',
        properties: {
          operazione: { type: 'string', enum: [...PDF_OPERATIONS] },
          file: {
            type: 'array',
            items: { type: 'string' },
            description:
              'I nomi dei PDF allegati. Per unisci scrivili sempre tutti, nell’ordine chiesto: il primo va davanti. Se manca: l’ultimo.'
          },
          pagine: { type: 'string', description: '1-3, 5. Per dividi le parti si separano con ; così: 1-3; 4-6.' },
          gradi: { type: 'integer', description: 'Per ruota, verso destra: 90, 180 o 270.' },
          // ! Text and not an object: with a space in a key («Codice fiscale») gemma4 writes a call Ollama refuses.
          campi: {
            type: 'string',
            description: 'Per compila: una riga per campo, «Nome del campo = valore». Per una casella: sì o no.'
          }
        },
        required: ['operazione']
      }
    }
  }
]

/** Whether a call is the PDF tool. */
export const isPdfCall = (call: OllamaToolCall): boolean => call.function.name === PDF_TOOL

/** An attached PDF with its place in the chat. */
type Attached = { name: string; messageId: string; index: number }

/** The PDFs of the chat that came from a file of this computer, oldest first. */
const pdfsOf = (conversation: Conversation): Attached[] =>
  conversation.messages.flatMap((message) =>
    message.role === 'user'
      ? attachmentsOf(message)
          .map((doc, index) => ({ name: doc.nome, messageId: message.id, index, path: doc.originalPath }))
          .filter((doc) => doc.path && /\.pdf$/i.test(doc.path))
          .map(({ path: _path, ...doc }) => doc)
      : []
  )

/**
 * Whether the chat ever had a PDF with its file on this computer. The tool is offered from then on, even if the
 * file is moved: in a chat the tool list may only grow, or Ollama rereads the whole chat.
 *
 * @param conversation - the chat
 * @returns true once one has been attached
 */
export const everHadPdf = (conversation: Conversation): boolean => pdfsOf(conversation).length > 0

/** What to tell the model when a PDF does not open. */
const CLOSED: Record<string, string> = {
  password: 'è protetto da password: dillo all’utente, che può salvarne una copia senza password.',
  slow: 'è troppo grande o complicato per essere aperto.'
}

/**
 * Opens the PDFs the model means and draws the card. A problem goes back to the model in the answer of the tool,
 * so it can try again. One card per answer.
 *
 * @param call - the call of the model
 * @param context - the chat and the answer being written
 * @returns true, so that the caller goes on with the next call
 */
export async function runPdfCall(
  call: OllamaToolCall,
  context: { conversation: Conversation; draft: UiMessage }
): Promise<true> {
  const { conversation, draft } = context
  const done = (content: string): true => {
    conversation.transcript.push({ role: 'tool', tool_name: PDF_TOOL, content })
    return true
  }
  const request = pdfRequest(call.function.arguments || {})
  if (draft.pdf) return done('In questa risposta c’è già una scheda PDF: ne propone una alla volta. Dillo all’utente.')
  if ('error' in request) return done(`Non riuscito: ${request.error}`)
  const found: (Attached & { bytes: Uint8Array })[] = []
  for (const pdf of pdfsOf(conversation)) {
    const bytes = await readOriginal(conversation.id, pdf.messageId, pdf.index, conversation)
    if (bytes) found.push({ ...pdf, bytes })
  }
  const picked = pickSources(
    found.map((pdf) => pdf.name),
    request.files,
    request.operation
  )
  if (isText(picked)) return done(`Non riuscito: ${picked}`)
  const opened: PdfOpened[] = []
  for (const { name, messageId, index, bytes } of picked.map((place) => found[place])) {
    try {
      const { pages, fields, signed } = await inspectInThread(bytes)
      const marks = { ...(signed ? { signed } : {}), ...(fields.length ? { form: true as const } : {}) }
      opened.push({ source: { name, messageId, index, pages, ...marks }, fields })
    } catch (error) {
      const why = CLOSED[error instanceof Error ? error.message : ''] ?? 'è rovinato e non si apre.'
      return done(`Non riuscito: «${name}» ${why}`)
    }
  }
  const card = pdfCard(request, opened)
  if ('error' in card) return done(`Non riuscito: ${card.error}`)
  draft.pdf = card
  return done(
    'Scheda mostrata all’utente con le pagine: il PDF non è ancora salvato, lo salva lui con «Salva PDF…». Dillo in una frase.'
  )
}
