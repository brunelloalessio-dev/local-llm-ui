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
const VOCI_MAX = 300
/** Two documents and a photo: a message carries no more than that. */
const INSIEME_MAX = 3
const FOTO: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

/** A path from the message that exists. */
type Trovato = { percorso: string; cartella: boolean }

/**
 * Turns a written path into a real one. Network addresses stay out.
 *
 * @param scritto - a path, `~/…` or `file:` URL
 * @returns the resolved path, or null if unusable
 */
function vero(scritto: string): string | null {
  try {
    const percorso = (/^file:/i.test(scritto) ? fileURLToPath(scritto) : scritto).replace(/^~(?=[\\/]|$)/, homedir())
    // ! Even just looking at \\server\folder would send the Windows credentials out.
    if (/^[\\/]{2}/.test(percorso) || !isAbsolute(percorso)) return null
    // With links, permission is asked for where they really lead.
    return realpathSync(percorso)
  } catch {
    return null
  }
}

/**
 * The files and folders a message names.
 *
 * @param testo - the message
 * @returns each existing one once
 */
function trovaNelTesto(testo: string): Trovato[] {
  const trovati = new Map<string, Trovato>()
  for (const candidati of pathsInText(testo)) {
    for (const scritto of candidati) {
      const percorso = vero(scritto)
      if (!percorso) continue
      try {
        const info = statSync(percorso)
        // No devices or pipes: reading them would never end.
        if (info.isFile() || info.isDirectory()) trovati.set(percorso, { percorso, cartella: info.isDirectory() })
      } catch {
        continue
      }
      break
    }
  }
  return [...trovati.values()]
}

/**
 * The name the attachment will have.
 *
 * @param trovato - a file or folder
 * @returns the file name, or «Elenco di … .txt» for a folder
 */
function nomeAllegato({ percorso, cartella }: Trovato): string {
  const nome = basename(percorso) || percorso
  return (cartella ? `Elenco di ${nome}.txt` : nome).slice(0, 120)
}

/**
 * A file's size for the folder listing.
 *
 * @param file - its path
 * @returns for example ` (12 KB)`, or empty if unknown
 */
function peso(file: string): string {
  try {
    const byte = statSync(file).size
    if (byte < 1024 * 1024) return ` (${Math.max(1, Math.round(byte / 1024))} KB)`
    return ` (${(byte / 1024 / 1024).toFixed(1).replace('.', ',')} MB)`
  } catch {
    return ''
  }
}

/**
 * Lists a folder: names only, not contents. Hidden files stay out.
 *
 * @param percorso - the folder
 * @returns the listing as text
 */
function elenco(percorso: string): string {
  const voci = readdirSync(percorso, { withFileTypes: true })
    .filter((voce) => !voce.name.startsWith('.'))
    .sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name, 'it'))
  const righe = voci
    .slice(0, VOCI_MAX)
    .map((voce) => (voce.isDirectory() ? `${voce.name}${sep}` : `${voce.name}${peso(join(percorso, voce.name))}`))
  if (voci.length > VOCI_MAX) righe.push(`…e altri ${voci.length - VOCI_MAX} elementi.`)
  return [
    `Cartella: ${percorso}`,
    'Qui ci sono solo i nomi: per leggere un file serve il suo percorso completo.',
    '',
    ...(righe.length ? righe : ['(vuota)'])
  ].join('\n')
}

/**
 * Reads an allowed file or folder.
 *
 * @param trovato - what to read
 * @returns name, MIME type and bytes
 * @throws with a readable message if too big or not PDF, text or photo
 */
function leggi(trovato: Trovato): { nome: string; mime: string; dati: Uint8Array } {
  const nome = nomeAllegato(trovato)
  if (trovato.cartella) return { nome, mime: 'text/plain', dati: Buffer.from(elenco(trovato.percorso)) }
  if (statSync(trovato.percorso).size > FILE_MAX) throw new Error(`«${nome}» è troppo pesante.`)
  const dati = readFileSync(trovato.percorso)
  const estensione = extname(trovato.percorso).toLowerCase()
  if (FOTO[estensione]) return { nome, mime: FOTO[estensione], dati }
  if (estensione === '.pdf') return { nome, mime: 'application/pdf', dati }
  // Code, notes, logs: without zero bytes it is text.
  if (dati.subarray(0, 8000).includes(0)) {
    throw new Error(`«${nome}» non lo so leggere: servono un PDF, un testo o una foto.`)
  }
  return { nome, mime: 'text/plain', dati }
}

/**
 * Turns a read error into words.
 *
 * @param errore - what was thrown
 * @param percorso - the file concerned
 * @returns the message, with a hint about macOS privacy settings
 */
function spiega(errore: unknown, percorso: string): string {
  const codice = (errore as NodeJS.ErrnoException).code
  if (codice === 'EPERM' || codice === 'EACCES') {
    const dove = process.platform === 'darwin' ? ' Controlla in Impostazioni di Sistema, Privacy e sicurezza, File e cartelle.' : ''
    return `Il computer non lascia aprire «${basename(percorso)}».${dove}`
  }
  return errore instanceof Error ? errore.message : 'Non riesco a leggere quel file.'
}

/**
 * Where the content will end up if it leaves this computer with that chat's model.
 *
 * @param modello - the chat's model, or empty for the default
 * @returns the external service's name, or null if it stays here
 */
async function doveEsce(modello: string): Promise<string | null> {
  const settings = getSettings()
  const scelto = modello || settings.defaultModel
  const subito = externalService(settings, scelto)
  if (subito || settings.provider === 'openai') return subito
  // A remote model can have any name: in that case only Ollama knows.
  return externalService(settings, scelto, (await ollamaStatus(settings)).remoti)
}

/**
 * Finds the paths in a message, asks permission and reads them.
 *
 * @param finestra - the window asking; without it nothing is read
 * @param testo - the message
 * @param gia - what is already attached
 * @param modello - the chat's model
 * @returns `letti` with the contents, `niente` to send as is, `annulla`, or `errore`
 */
export async function guardaPercorsi(
  finestra: BrowserWindow | null,
  testo: string,
  gia: AlreadyAttached,
  modello = ''
): Promise<InspectedFiles> {
  const trovati = trovaNelTesto(String(testo || ''))
    // After «Modifica» the attachments are already there: do not ask again.
    .filter((trovato) => !gia.documenti.includes(nomeAllegato(trovato)))
    .filter((trovato) => !(gia.foto && FOTO[extname(trovato.percorso).toLowerCase()]))
    .slice(0, INSIEME_MAX)
  if (!finestra || !trovati.length) return { esito: 'niente' }

  const uno = trovati.length === 1
  const esterno = await doveEsce(modello)
  const note = [
    trovati.some((trovato) => trovato.cartella) ? 'Di una cartella vede solo i nomi dei file.' : '',
    esterno ? `Il modello è su ${esterno}: il contenuto uscirà da questo computer.` : ''
  ].filter(Boolean)
  const { response } = await dialog.showMessageBox(finestra, {
    title: 'Fioca',
    type: 'question',
    message: !uno
      ? 'Far guardare a Fioca questi file?'
      : trovati[0].cartella
        ? 'Far guardare a Fioca questa cartella?'
        : 'Far leggere a Fioca questo file?',
    detail: [trovati.map((trovato) => trovato.percorso).join('\n'), ...note].join('\n\n'),
    buttons: ['Consenti', 'Invia senza leggere', 'Annulla'],
    defaultId: 0,
    cancelId: 2,
    noLink: true
  })
  if (response === 1) return { esito: 'niente' }
  if (response !== 0) return { esito: 'annulla' }

  const elementi: Extract<InspectedFiles, { esito: 'letti' }>['elementi'] = []
  for (const trovato of trovati) {
    try {
      elementi.push(leggi(trovato))
    } catch (error) {
      return { esito: 'errore', errore: spiega(error, trovato.percorso) }
    }
  }
  return { esito: 'letti', elementi }
}
