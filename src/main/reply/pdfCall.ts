// The tool that works on the attached PDFs: it opens them and draws a card under the answer. Nothing is saved here.
import { attachmentsOf, photosOf } from '../../shared/attachments'
import {
  PDF_OPERATIONS,
  PDF_TOOL,
  pdfCard,
  pdfRequest,
  pickSources,
  type PdfCandidate,
  type PdfOpened
} from '../../shared/pdfCard'
import type { Conversation, OllamaToolCall, UiMessage } from '../../shared/types'
import { fold } from '../../shared/memorySearch'
import { isText, oneLine } from '../../shared/validate'
import type { ToolDef } from '../ollama'
import { readOriginal, readPhoto } from '../originals'
import { inspectInThread } from '../pdfRunner'

/**
 * Joining, asked for photos alone. ! A name of its own: with «unisci» alone gemma4 answers that it cannot make a PDF
 * out of a picture (22/12/2026).
 */
const PHOTOS_ONLY = 'foto_in_pdf'

/** The function offered in the window, from the first attached PDF or photo on. */
export const PDF_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: PDF_TOOL,
      description:
        'Crea un PDF nuovo dai PDF o dalle foto della chat: foto_in_pdf (le foto mandate, anche una sola, diventano un PDF), unisci (più PDF in uno), estrai (tiene solo alcune pagine), ruota, dividi (in più file), compila (scrive nei campi di un modulo), firma (l’utente disegna la firma e la mette lui), numera (numeri di pagina). ' +
        'L’utente vede le pagine e lo salva lui con un clic; l’originale non cambia. Per compila chiamala SUBITO, senza campi: risponde con i nomi dei campi del modulo, poi richiamala con i valori. Non chiedere i nomi dei campi all’utente. Non per leggere o riassumere un PDF.',
      parameters: {
        type: 'object',
        properties: {
          operazione: { type: 'string', enum: [...PDF_OPERATIONS, PHOTOS_ONLY] },
          file: {
            type: 'array',
            items: { type: 'string' },
            description:
              'I nomi dei PDF allegati. Per unisci scrivili sempre tutti, nell’ordine chiesto: il primo va davanti. Si possono unire anche le foto: «foto 1», «foto 2», nell’ordine in cui sono state mandate. Se manca: l’ultimo.'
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

/**
 * A line of the instructions for the chats where the tool is offered. ! Without it gemma4, in front of a picture,
 * says that it cannot make a PDF, or that it has made one (22/12/2026).
 */
export const PDF_HINT =
  'Puoi creare file PDF: se l’utente vuole un PDF delle foto che ha mandato, chiama lavora_pdf con foto_in_pdf (con numera se vuole i numeri di pagina), senza trascriverle. Non dire mai che un PDF è pronto se non hai chiamato lavora_pdf.'

/** Whether a call is the PDF tool. */
export const isPdfCall = (call: OllamaToolCall): boolean => call.function.name === PDF_TOOL

/** An attached PDF or photo with its place in the chat; a photo with its number too. */
type Attached = PdfCandidate & { messageId: string; index: number; number?: number }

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

/** The photos of the chat, oldest first, numbered as the model is told to call them. */
function photosIn(conversation: Conversation): Attached[] {
  const sent = conversation.messages.filter((message) => message.role === 'user' && photosOf(message).length)
  return sent
    .flatMap((message) =>
      photosOf(message).map((_, index) => ({
        messageId: message.id,
        index,
        photo: message === sent.at(-1) ? ('latest' as const) : ('earlier' as const)
      }))
    )
    .map((photo, place) => ({ ...photo, name: `foto ${place + 1}`, number: place + 1 }))
}

/**
 * Whether the chat ever had a photo, or a PDF with its file on this computer. The tool is offered from then on, even if the
 * file is moved: in a chat the tool list may only grow, or Ollama rereads the whole chat.
 *
 * @param conversation - the chat
 * @returns true once one has been attached
 */
export const everHadPdf = (conversation: Conversation): boolean =>
  pdfsOf(conversation).length > 0 || photosIn(conversation).length > 0

/** Whether the files the model wrote hold this photo. @param asked - not trusted @param name - «foto 1» */
const namesPhoto = (asked: unknown, name: string): boolean =>
  (Array.isArray(asked) ? asked : [asked]).some((item) => fold(oneLine(item, 200)) === name)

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
  const args = call.function.arguments || {}
  // Page numbers asked for photos and nothing else: the photos become the PDF, and the numbers are on.
  const numbered = args.operazione === 'numera' && !pdfsOf(conversation).length
  const photosOnly = numbered || args.operazione === PHOTOS_ONLY
  const photos = photosIn(conversation)
  /** Those of the latest message, and the earlier ones the model names: it often writes only the first. */
  const wanted = photos.filter((photo) => photo.photo === 'latest' || namesPhoto(args.file, photo.name))
  const request = pdfRequest(
    photosOnly
      ? { ...args, operazione: 'unisci', ...(numbered ? { file: wanted.map((photo) => photo.name) } : {}) }
      : args
  )
  if (draft.pdf) return done('In questa risposta c’è già una scheda PDF: ne propone una alla volta. Dillo all’utente.')
  if ('error' in request) return done(`Non riuscito: ${request.error}`)
  const found: (Attached & { bytes: Uint8Array })[] = []
  for (const pdf of pdfsOf(conversation)) {
    const bytes = await readOriginal(conversation.id, pdf.messageId, pdf.index, conversation)
    if (bytes) found.push({ ...pdf, bytes })
  }
  for (const photo of photos) {
    const bytes = readPhoto(conversation.id, photo.messageId, photo.index, conversation)
    if (bytes) found.push({ ...photo, bytes })
  }
  if (photosOnly) {
    found.splice(0, found.length, ...found.filter((file) => file.photo))
    if (!found.length) return done('Non riuscito: in questa chat non c’è nessuna foto.')
  }
  const picked = pickSources(found, request.files, request.operation)
  if (isText(picked)) return done(`Non riuscito: ${picked}`)
  const opened: PdfOpened[] = []
  for (const { name, messageId, index, number, bytes } of picked.map((place) => found[place])) {
    try {
      const { pages, fields, signed } = await inspectInThread(bytes)
      const marks = {
        ...(signed ? { signed } : {}),
        ...(fields.length ? { form: true as const } : {}),
        ...(number ? { photo: number } : {})
      }
      opened.push({ source: { name, messageId, index, pages, ...marks }, fields })
    } catch (error) {
      const why = CLOSED[error instanceof Error ? error.message : ''] ?? 'è rovinato e non si apre.'
      return done(`Non riuscito: «${name}» ${why}`)
    }
  }
  const card = pdfCard(request, opened)
  if ('error' in card) return done(`Non riuscito: ${card.error}`)
  draft.pdf = numbered ? { ...card, operation: 'numera' } : card
  if (request.operation === 'firma')
    return done(
      'Scheda mostrata all’utente: la firma la disegna e la mette lui con «Metti la firma», poi salva. È un disegno, non una firma digitale. Dillo in una frase.'
    )
  return done(
    'Scheda mostrata all’utente con le pagine: il PDF non è ancora salvato, lo salva lui con «Salva PDF…». Dillo in una frase.'
  )
}
