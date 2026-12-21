/**
 * The click on the PDF card: makes the new PDF and saves it where the person says.
 *
 * ! The only place that writes it, and only from the computer's window: it is not in `operations.ts`. The path comes
 * from the system's own dialog, never from the model or the page, and the originals are never written over.
 */
import { BrowserWindow, dialog, ipcMain } from 'electron'
import { existsSync, statSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { editedPdf, type PdfOnMessage, type PdfSource } from '../shared/pdfCard'
import { stampsFrom } from '../shared/pdfStamps'
import { isText } from '../shared/validate'
import { computerTexts } from './language'
import { pathOf, readOriginal, readPhoto } from './originals'
import { buildInThread } from './pdfRunner'
import { snapshot } from './service/common'
import { getConversation, saveConversation } from './store'

/** The two questions to the person: where the file goes, or in which folder the parts go. Null when closed. */
export type SaveDialogs = {
  file: (name: string) => Promise<string | null>
  folder: () => Promise<string | null>
}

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

/** A name not taken yet in a folder: `contratto-1.pdf`, or `contratto-1 (2).pdf`. */
function freeName(folder: string, name: string): string {
  for (let copy = 1; ; copy += 1) {
    const path = join(folder, copy === 1 ? `${name}.pdf` : `${name} (${copy}).pdf`)
    if (!existsSync(path)) return path
  }
}

/**
 * Whether two paths lead to the same file. ! By its number on the disk: the same file can be named in many ways (a
 * link, another case of the letters), and comparing the names would let an original be written over.
 */
function sameFile(one: string, other: string): boolean {
  const [a, b] = [one, other].map((path) => statSync(path, { bigint: true, throwIfNoEntry: false }))
  return Boolean(a && b && a.dev === b.dev && a.ino === b.ino)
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
  const picked = await options.dialogs.file(`${base}-${computerTexts().pdf.suffix[card.operation]}.pdf`)
  if (!picked) return null
  const named = /\.pdf$/i.test(picked)
  // ! The system asked about the name as it was written: with «.pdf» added it may be another file, never replaced.
  const target = named ? picked : freeName(dirname(picked), basename(picked))
  if (options.originals.some((original) => sameFile(original, target))) return 'original'
  await writeFile(target, files[0], { flag: named ? 'w' : 'wx' })
  return { savedAs: basename(target) }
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

/** The system's dialogs, on the window that asked. */
function systemDialogs(parent: BrowserWindow | null): SaveDialogs {
  const words = computerTexts().pdf
  return {
    file: async (name) => {
      const options = { title: words.saveTitle, defaultPath: name, filters: [{ name: 'PDF', extensions: ['pdf'] }] }
      const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
      return result.canceled || !result.filePath ? null : result.filePath
    },
    folder: async () => {
      const options = {
        title: words.folderTitle,
        message: words.folderTitle,
        properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[]
      }
      const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
      return result.canceled ? null : (result.filePaths[0] ?? null)
    }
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
