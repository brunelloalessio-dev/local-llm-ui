/**
 * The click on the PDF card: makes the new PDF and saves it where the person says.
 *
 * ! The only place that writes it, and only from the computer's window: it is not in `operations.ts`. The path comes
 * from the system's own dialog, never from the model or the page, and the originals are never written over.
 */
import { BrowserWindow, ipcMain } from 'electron'
import { writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { editedPdf, type PdfOnMessage, type PdfSource } from '../shared/pdfCard'
import { stampsFrom } from '../shared/pdfStamps'
import { isText } from '../shared/validate'
import { computerTexts } from './language'
import { pathOf, readOriginal, readPhoto } from './originals'
import { buildInThread } from './pdfRunner'
import { freeName, saveOne, systemDialogs, type SaveDialogs } from './pdfSave'
import { snapshot } from './service/common'
import { getConversation, saveConversation } from './store'

/** What became of the click. */
type Outcome = { ok: boolean; errore?: string; canceled?: true }

/** Cards being saved right now, by message: a second click waits for the first. */
const saving = new Set<string>()

/**
 * Changes the card of a message, reading the chat again first: it may have changed while the file was written.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param card - the card to put on it
 */
function mark(conversationId: string, messageId: string, card: PdfOnMessage): void {
  const fresh = getConversation(conversationId)
  const target = fresh?.messages.find((item) => item.id === messageId)
  if (!fresh || !target?.pdf) return
  target.pdf = card
  saveConversation(fresh)
}

/**
 * Writes the new files.
 *
 * @param files - the bytes, one for each part
 * @param card - the card they come from
 * @param options.dialogs - where to ask
 * @param options.originals - the paths that must not be written over
 * @returns what it was saved as, `null` when the dialog was closed, `original` when an original was chosen
 */
async function write(
  files: Uint8Array[],
  card: PdfOnMessage,
  options: { dialogs: SaveDialogs; originals: string[] }
): Promise<{ savedAs: string } | 'original' | null> {
  const base = card.sources[0].name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '-') || 'documento'
  if (files.length > 1) {
    const folder = await options.dialogs.folder()
    if (!folder) return null
    // «wx»: never over a file that is already there, not even one made in between.
    for (const [index, bytes] of files.entries())
      await writeFile(freeName(folder, `${base}-${index + 1}`), bytes, { flag: 'wx' })
    return { savedAs: basename(folder) }
  }
  return saveOne(files[0], { ...options, name: `${base}-${computerTexts().pdf.suffix[card.operation]}.pdf` })
}

/** The bytes of a file of the card: a photo is in the chat, a PDF is still where it was attached from. */
const bytesOf = async (conversationId: string, source: PdfSource): Promise<Uint8Array | null> =>
  source.photo
    ? readPhoto(conversationId, source.messageId, source.index)
    : readOriginal(conversationId, source.messageId, source.index)

/**
 * Answers the card: saves the new PDF, or drops it.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param choice - `salva` or `no`
 * @param edit - the pages and values as they are on screen, not trusted
 * @param dialogs - where to ask the person
 * @returns whether it went well, and why not
 */
export async function decidePdf(
  conversationId: string,
  messageId: string,
  choice: 'salva' | 'no',
  edit: unknown,
  dialogs: SaveDialogs
): Promise<Outcome> {
  const words = computerTexts().pdf
  const saved = getConversation(conversationId)?.messages.find((item) => item.id === messageId)?.pdf
  if (!saved) return { ok: false, errore: words.gone }
  if (saved.state !== 'proposed' || saving.has(messageId)) return { ok: true }
  if (choice === 'no') {
    mark(conversationId, messageId, { ...saved, state: 'dropped' })
    return { ok: true }
  }
  const card = editedPdf(saved, edit ?? {})
  // ! Used for this file only: `mark` below saves the card, which never carries the picture of the signature.
  const stamps = card && stampsFrom(edit ?? {}, card.pages.length)
  if (!card || !stamps) return { ok: false, errore: words.failed }
  saving.add(messageId)
  try {
    const documents = card.sources.filter((source) => !source.photo)
    const paths = documents.map((source) => pathOf(conversationId, source.messageId, source.index))
    const files = await Promise.all(card.sources.map((source) => bytesOf(conversationId, source)))
    if (files.some((file) => !file) || paths.some((path) => !path)) return { ok: false, errore: words.missing }
    const made = await buildInThread(files as Uint8Array[], { pages: card.pages, fields: card.fields, ...stamps })
    const result = await write(made, card, { dialogs, originals: paths as string[] })
    if (result === null) return { ok: false, canceled: true }
    if (result === 'original') return { ok: false, errore: words.original }
    mark(conversationId, messageId, { ...card, state: 'saved', savedAs: result.savedAs })
    return { ok: true }
  } catch (error) {
    const locked = error instanceof Error && error.message === 'password'
    return { ok: false, errore: locked ? words.password : words.failed }
  } finally {
    saving.delete(messageId)
  }
}

ipcMain.handle(
  'pdf:decide',
  async (event, conversationId: unknown, messageId: unknown, choice: unknown, edit: unknown) => {
    const valid = isText(conversationId) && isText(messageId) && (choice === 'salva' || choice === 'no')
    const result = valid
      ? await decidePdf(
          conversationId,
          messageId,
          choice,
          edit,
          systemDialogs(BrowserWindow.fromWebContents(event.sender))
        )
      : { ok: false, errore: computerTexts().pdf.gone }
    return { ...result, state: snapshot({ remoto: false }) }
  }
)
