/**
 * Files on the computer named in a message. They are read only from the window and only
 * after permission.
 * ! The model has no tool to open them on its own, so a web page read during a search
 * ! cannot make it take anything.
 */
import { dialog, type BrowserWindow } from 'electron'
import { readdirSync, readFileSync, realpathSync, statSync } from 'fs'
import { homedir } from 'os'
import { basename, extname, isAbsolute, join, sep } from 'path'
import { fileURLToPath } from 'url'
import { pathsInText } from '../shared/typedPaths'
import { externalService } from '../shared/modelLocation'
import type { InspectedFiles, AlreadyAttached } from '../shared/types'
import { ollamaStatus } from './ollama'
import { getSettings } from './store'

/** Largest file read, and most entries listed for a folder. */
const FILE_MAX = 20 * 1024 * 1024
const ENTRIES_MAX = 300
/** Two documents and a photo: a message carries no more than that. */
const AT_ONCE_MAX = 3
const PHOTO_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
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
  return (isFolder ? `Elenco di ${name}.txt` : name).slice(0, 120)
}

/**
 * A file's size for the folder listing.
 *
 * @param file - its path
 * @returns for example ` (12 KB)`, or empty if unknown
 */
function sizeLabel(file: string): string {
  try {
    const bytes = statSync(file).size
    if (bytes < 1024 * 1024) return ` (${Math.max(1, Math.round(bytes / 1024))} KB)`
    return ` (${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB)`
  } catch {
    return ''
  }
}

/**
 * Lists a folder: names only, not contents. Hidden files stay out.
 *
 * @param path - the folder
 * @returns the listing as text
 */
function folderListing(path: string): string {
  const entries = readdirSync(path, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name, 'it'))
  const lines = entries
    .slice(0, ENTRIES_MAX)
    .map((entry) => (entry.isDirectory() ? `${entry.name}${sep}` : `${entry.name}${sizeLabel(join(path, entry.name))}`))
  if (entries.length > ENTRIES_MAX) lines.push(`…e altri ${entries.length - ENTRIES_MAX} elementi.`)
  return [
    `Cartella: ${path}`,
    'Qui ci sono solo i nomi: per leggere un file serve il suo percorso completo.',
    '',
    ...(lines.length ? lines : ['(vuota)'])
  ].join('\n')
}

/**
 * Reads an allowed file or folder.
 *
 * @param item - what to read
 * @returns name, MIME type and bytes
 * @throws with a readable message if too big or not PDF, text or photo
 */
function readFound(item: Found): { nome: string; mime: string; dati: Uint8Array } {
  const name = attachmentName(item)
  if (item.cartella) return { nome: name, mime: 'text/plain', dati: Buffer.from(folderListing(item.percorso)) }
  if (statSync(item.percorso).size > FILE_MAX) throw new Error(`«${name}» è troppo pesante.`)
  const data = readFileSync(item.percorso)
  const extension = extname(item.percorso).toLowerCase()
  if (PHOTO_TYPES[extension]) return { nome: name, mime: PHOTO_TYPES[extension], dati: data }
  if (extension === '.pdf') return { nome: name, mime: 'application/pdf', dati: data }
  // Code, notes, logs: without zero bytes it is text.
  if (data.subarray(0, 8000).includes(0)) {
    throw new Error(`«${name}» non lo so leggere: servono un PDF, un testo o una foto.`)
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
  if (code === 'EPERM' || code === 'EACCES') {
    const where =
      process.platform === 'darwin'
        ? ' Controlla in Impostazioni di Sistema, Privacy e sicurezza, File e cartelle.'
        : ''
    return `Il computer non lascia aprire «${basename(path)}».${where}`
  }
  return error instanceof Error ? error.message : 'Non riesco a leggere quel file.'
}

/**
 * Where the content will end up if it leaves this computer with that chat's model.
 *
 * @param model - the chat's model, or empty for the default
 * @returns the external service's name, or null if it stays here
 */
async function externalDestination(model: string): Promise<string | null> {
  const settings = getSettings()
  const chosen = model || settings.defaultModel
  const known = externalService(settings, chosen)
  if (known || settings.provider === 'openai') return known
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
 * @returns `letti` with the contents, `niente` to send as is, `annulla`, or `errore`
 */
export async function inspectPaths(
  window: BrowserWindow | null,
  text: string,
  already: AlreadyAttached,
  model = ''
): Promise<InspectedFiles> {
  const found = findInText(String(text || ''))
    // After «Modifica» the attachments are already there: do not ask again.
    .filter((item) => !already.documenti.includes(attachmentName(item)))
    .filter((item) => !(already.foto && PHOTO_TYPES[extname(item.percorso).toLowerCase()]))
    .slice(0, AT_ONCE_MAX)
  if (!window || !found.length) return { esito: 'niente' }

  const single = found.length === 1
  const external = await externalDestination(model)
  const notes = [
    found.some((item) => item.cartella) ? 'Di una cartella vede solo i nomi dei file.' : '',
    external ? `Il modello è su ${external}: il contenuto uscirà da questo computer.` : ''
  ].filter(Boolean)
  const { response } = await dialog.showMessageBox(window, {
    title: 'Fioca',
    type: 'question',
    message: !single
      ? 'Far guardare a Fioca questi file?'
      : found[0].cartella
        ? 'Far guardare a Fioca questa cartella?'
        : 'Far leggere a Fioca questo file?',
    detail: [found.map((item) => item.percorso).join('\n'), ...notes].join('\n\n'),
    buttons: ['Consenti', 'Invia senza leggere', 'Annulla'],
    defaultId: 0,
    cancelId: 2,
    noLink: true
  })
  if (response === 1) return { esito: 'niente' }
  if (response !== 0) return { esito: 'annulla' }

  const items: Extract<InspectedFiles, { esito: 'letti' }>['elementi'] = []
  for (const item of found) {
    try {
      items.push(readFound(item))
    } catch (error) {
      return { esito: 'errore', errore: explainError(error, item.percorso) }
    }
  }
  return { esito: 'letti', elementi: items }
}
