/**
 * I file del computer scritti in un messaggio. Si leggono solo dalla finestra e solo
 * dopo il permesso: il modello non ha uno strumento per aprirli da solo, così una
 * pagina web letta durante una ricerca non può fargli prendere niente.
 */
import { dialog, type BrowserWindow } from 'electron'
import { readdirSync, readFileSync, realpathSync, statSync } from 'fs'
import { homedir } from 'os'
import { basename, extname, isAbsolute, join, sep } from 'path'
import { fileURLToPath } from 'url'
import { percorsiNelTesto } from '../shared/fileScritti'
import { servizioEsterno } from '../shared/modello'
import type { FileGuardati, GiaAllegati } from '../shared/types'
import { ollamaStatus } from './ollama'
import { getSettings } from './store'

const FILE_MAX = 20 * 1024 * 1024
const VOCI_MAX = 300
/** Due documenti e una foto: di più un messaggio non ne porta. */
const INSIEME_MAX = 3
const FOTO: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
}

type Trovato = { percorso: string; cartella: boolean }

/** Il percorso scritto, diventato un percorso vero. Gli indirizzi di rete restano fuori. */
function vero(scritto: string): string | null {
  try {
    const percorso = (/^file:/i.test(scritto) ? fileURLToPath(scritto) : scritto).replace(/^~(?=[\\/]|$)/, homedir())
    // Anche solo guardare \\server\cartella manderebbe fuori le credenziali di Windows.
    if (/^[\\/]{2}/.test(percorso) || !isAbsolute(percorso)) return null
    // Con i collegamenti si chiede il permesso per dove portano davvero.
    return realpathSync(percorso)
  } catch {
    return null
  }
}

function trovaNelTesto(testo: string): Trovato[] {
  const trovati = new Map<string, Trovato>()
  for (const candidati of percorsiNelTesto(testo)) {
    for (const scritto of candidati) {
      const percorso = vero(scritto)
      if (!percorso) continue
      try {
        const info = statSync(percorso)
        // Niente dispositivi o code: leggerli non finirebbe mai.
        if (info.isFile() || info.isDirectory()) trovati.set(percorso, { percorso, cartella: info.isDirectory() })
      } catch {
        continue
      }
      break
    }
  }
  return [...trovati.values()]
}

function nomeAllegato({ percorso, cartella }: Trovato): string {
  const nome = basename(percorso) || percorso
  return (cartella ? `Elenco di ${nome}.txt` : nome).slice(0, 120)
}

function peso(file: string): string {
  try {
    const byte = statSync(file).size
    if (byte < 1024 * 1024) return ` (${Math.max(1, Math.round(byte / 1024))} KB)`
    return ` (${(byte / 1024 / 1024).toFixed(1).replace('.', ',')} MB)`
  } catch {
    return ''
  }
}

/** Di una cartella si vedono i nomi, non i contenuti. I file nascosti restano fuori. */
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

function leggi(trovato: Trovato): { nome: string; mime: string; dati: Uint8Array } {
  const nome = nomeAllegato(trovato)
  if (trovato.cartella) return { nome, mime: 'text/plain', dati: Buffer.from(elenco(trovato.percorso)) }
  if (statSync(trovato.percorso).size > FILE_MAX) throw new Error(`«${nome}» è troppo pesante.`)
  const dati = readFileSync(trovato.percorso)
  const estensione = extname(trovato.percorso).toLowerCase()
  if (FOTO[estensione]) return { nome, mime: FOTO[estensione], dati }
  if (estensione === '.pdf') return { nome, mime: 'application/pdf', dati }
  // Codice, appunti, registri: se non ci sono byte a zero è testo.
  if (dati.subarray(0, 8000).includes(0)) {
    throw new Error(`«${nome}» non lo so leggere: servono un PDF, un testo o una foto.`)
  }
  return { nome, mime: 'text/plain', dati }
}

function spiega(errore: unknown, percorso: string): string {
  const codice = (errore as NodeJS.ErrnoException).code
  if (codice === 'EPERM' || codice === 'EACCES') {
    const dove = process.platform === 'darwin' ? ' Controlla in Impostazioni di Sistema, Privacy e sicurezza, File e cartelle.' : ''
    return `Il computer non lascia aprire «${basename(percorso)}».${dove}`
  }
  return errore instanceof Error ? errore.message : 'Non riesco a leggere quel file.'
}

/** Dove finirà il contenuto, se esce da questo computer, con il modello di quella chat. */
async function doveEsce(modello: string): Promise<string | null> {
  const settings = getSettings()
  const scelto = modello || settings.defaultModel
  const subito = servizioEsterno(settings, scelto)
  if (subito || settings.provider === 'openai') return subito
  // Un modello remoto può avere un nome qualsiasi: in quel caso lo sa solo Ollama.
  return servizioEsterno(settings, scelto, (await ollamaStatus(settings)).remoti)
}

export async function guardaPercorsi(
  finestra: BrowserWindow | null,
  testo: string,
  gia: GiaAllegati,
  modello = ''
): Promise<FileGuardati> {
  const trovati = trovaNelTesto(String(testo || ''))
    // Dopo «Modifica» gli allegati ci sono già: non si richiede un'altra volta.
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

  const elementi: Extract<FileGuardati, { esito: 'letti' }>['elementi'] = []
  for (const trovato of trovati) {
    try {
      elementi.push(leggi(trovato))
    } catch (error) {
      return { esito: 'errore', errore: spiega(error, trovato.percorso) }
    }
  }
  return { esito: 'letti', elementi }
}
