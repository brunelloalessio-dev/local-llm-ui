/**
 * Files on the computer named in a message. They are read only from the window and only
 * after permission.
 * ! The model has no tool to open them on its own, so a web page read during a search
 * ! cannot make it take anything.
 */
import { dialog, type BrowserWindow } from 'electron'
import { readFileSync, realpathSync, statSync } from 'fs'
import { homedir } from 'os'
import { basename, extname, isAbsolute } from 'path'
import { fileURLToPath } from 'url'
import { pathsInText } from '../shared/typedPaths'
import { externalService, isHomeAddress } from '../shared/modelLocation'
import type { InspectedFiles, AlreadyAttached } from '../shared/types'
import { ollamaStatus } from './ollama'
import { getSettings } from './store'
import { FILE_MAX, PATHS_AT_ONCE } from '../shared/limits'
import { computerTexts } from './language'
import { folderReport } from './folderRead'
import { grantPath } from './fileGrants'

const PHOTO_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

/** Word and Excel go to the page as they are: it is the page that takes the text out. */
const OFFICE_TYPES: Record<string, string> = {
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.epub': 'application/epub+zip',
  // The old formats too: the window's page hands them back to the computer to read (`oldOffice.ts`).
  '.doc': 'application/msword',
  '.xls': 'application/vnd.ms-excel'
}

/** A path from the message that exists. */
type Found = { percorso: string; cartella: boolean }

/**
 * Turns a written path into a real one. Network addresses stay out.
 *
 * @param typed - a path, `~/…` or `file:` URL
 * @returns the resolved path, or null if unusable
 */
function realPath(typed: string): string | null {
  try {
    const path = (/^file:/i.test(typed) ? fileURLToPath(typed) : typed).replace(/^~(?=[\\/]|$)/, homedir())
    // ! Even just looking at \\server\folder would send the Windows credentials out.
    if (/^[\\/]{2}/.test(path) || !isAbsolute(path)) return null
    // With links, permission is asked for where they really lead.
    return realpathSync(path)
  } catch {
    return null
  }
}

/**
 * The files and folders a message names.
 *
 * @param text - the message
 * @returns each existing one once
 */
function findInText(text: string): Found[] {
  const found = new Map<string, Found>()
  for (const candidates of pathsInText(text)) {
    for (const typed of candidates) {
      const path = realPath(typed)
      if (!path) continue
      try {
        const info = statSync(path)
        // No devices or pipes: reading them would never end.
        if (info.isFile() || info.isDirectory()) found.set(path, { percorso: path, cartella: info.isDirectory() })
      } catch {
        continue
      }
      break
    }
  }
  return [...found.values()]
}

/**
 * The name the attachment will have.
 *
 * @param item - a file or folder
 * @returns the file name, or «Elenco di … .txt» for a folder
 */
function attachmentName({ percorso: path, cartella: isFolder }: Found): string {
  const name = basename(path) || path
  const full = isFolder ? computerTexts().computer.files.listingName(name) : name
  // The page tells Word and Excel by the extension: a very long name keeps it.
  const extension = extname(full).slice(0, 12)
  return full.length > 120 ? full.slice(0, 120 - extension.length) + extension : full
}

/**
 * Reads an allowed file or folder.
 *
 * @param item - what to read
 * @returns a promise of the name, the MIME type and the bytes
 * @throws with a readable message if too big or not PDF, Word, Excel, text or photo
 */
async function readFound(item: Found): Promise<{ nome: string; mime: string; dati: Uint8Array }> {
  const name = attachmentName(item)
  if (item.cartella) return { nome: name, mime: 'text/plain', dati: Buffer.from(await folderReport(item.percorso)) }
  if (statSync(item.percorso).size > FILE_MAX) throw new Error(computerTexts().computer.files.tooBig(name))
  const data = readFileSync(item.percorso)
  const extension = extname(item.percorso).toLowerCase()
  if (PHOTO_TYPES[extension]) return { nome: name, mime: PHOTO_TYPES[extension], dati: data }
  if (extension === '.pdf') return { nome: name, mime: 'application/pdf', dati: data }
  if (OFFICE_TYPES[extension]) return { nome: name, mime: OFFICE_TYPES[extension], dati: data }
  // Code, notes, logs: without zero bytes it is text.
  if (data.subarray(0, 8000).includes(0)) {
    throw new Error(computerTexts().computer.files.unreadable(name))
  }
  return { nome: name, mime: 'text/plain', dati: data }
}

/**
 * Turns a read error into words.
 *
 * @param error - what was thrown
 * @param path - the file concerned
 * @returns the message, with a hint about macOS privacy settings
 */
function explainError(error: unknown, path: string): string {
  const code = (error as NodeJS.ErrnoException).code
  const texts = computerTexts().computer.files
  if (code === 'EPERM' || code === 'EACCES') {
    const where = process.platform === 'darwin' ? ` ${texts.macPrivacy}` : ''
    return `${texts.notAllowed(basename(path))}${where}`
  }
  return error instanceof Error ? error.message : texts.cannotRead
}

/**
 * Where the content will end up if it leaves this computer with that chat's model.
 *
 * @param model - the chat's model, or empty for the default
 * @returns the external service's name, or null if it stays here
 */
export async function externalDestination(model: string): Promise<string | null> {
  const settings = getSettings()
  const chosen = model || settings.defaultModel
  const known = externalService(settings, chosen)
  if ((known && !isHomeAddress(known)) || settings.provider === 'openai') return known
  // A remote model can have any name: in that case only Ollama knows.
  return externalService(settings, chosen, (await ollamaStatus(settings)).remoti)
}

/**
 * Finds the paths in a message, asks permission and reads them.
 *
 * @param window - the window asking; without it nothing is read
 * @param text - the message
 * @param already - what is already attached
 * @param model - the chat's model
 * @param conversationId - the chat the message goes to: files allowed here are open to its model only
 * @returns `letti` with the contents, `niente` to send as is, `annulla`, or `errore`
 */
export async function inspectPaths(
  window: BrowserWindow | null,
  text: string,
  already: AlreadyAttached,
  model = '',
  conversationId = ''
): Promise<InspectedFiles> {
  const found = findInText(String(text || ''))
    // After «Modifica» the attachments are already there: do not ask again.
    .filter((item) => !already.documenti.includes(attachmentName(item)))
    .filter((item) => !(already.foto && PHOTO_TYPES[extname(item.percorso).toLowerCase()]))
    .slice(0, PATHS_AT_ONCE)
  if (!window || !found.length) return { esito: 'niente' }

  const single = found.length === 1
  const external = await externalDestination(model)
  const texts = computerTexts().computer.files
  const notes = [
    found.some((item) => item.cartella) ? texts.folderScope : '',
    external ? texts.goesOut(external) : ''
  ].filter(Boolean)
  const { response } = await dialog.showMessageBox(window, {
    title: 'Fioca',
    type: 'question',
    message: !single ? texts.several : found[0].cartella ? texts.folder : texts.one,
    detail: [found.map((item) => item.percorso).join('\n'), ...notes].join('\n\n'),
    buttons: [texts.allow, texts.sendWithout, texts.cancel],
    defaultId: 0,
    cancelId: 2,
    noLink: true
  })
  if (response === 1) return { esito: 'niente' }
  if (response !== 0) return { esito: 'annulla' }
  // ! Only here: a proposal to change a file may name only what this dialog allowed.
  for (const item of found) grantPath(conversationId, item.percorso, item.cartella ? 'folder' : 'file')

  const items: Extract<InspectedFiles, { esito: 'letti' }>['elementi'] = []
  for (const item of found) {
    try {
      // A folder becomes a report written on the spot: there is no file to show afterwards.
      items.push({ ...(await readFound(item)), ...(item.cartella ? {} : { originalPath: item.percorso }) })
    } catch (error) {
      return { esito: 'errore', errore: explainError(error, item.percorso) }
    }
  }
  return { esito: 'letti', elementi: items }
}
