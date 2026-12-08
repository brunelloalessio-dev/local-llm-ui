/**
 * Quello che serve per partire: Ollama, un modello, il Python della ricerca.
 * Si controlla e si sistema solo dalla finestra del computer (vedi index.ts).
 */
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { statfs } from 'fs/promises'
import { totalmem } from 'os'
import { dirname, join } from 'path'
import { installato, modelloConsigliato } from '../shared/modelli'
import { versioneBasta } from '../shared/python'
import { leggiRiga, mancaSpazio, ollamaQui, somma, type Strati } from '../shared/scaricamento'
import type { EsitoProva, Preparazione, PreparazioneApi, Ricerca, Scaricamento } from '../shared/types'
import { rispostaInCorso } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus, streamChat } from './ollama'
import { pythonDiPartenza } from './percorsi'
import { dispositivoVisto } from './remote'
import { getSettings, getState, primaVolta, saveConversation, sceltaFatta, updateSettings } from './store'

type Esito = { ok: boolean; uscita: string; errori: string }

function esegui(comando: string, argomenti: string[], attesa = 20_000): Promise<Esito> {
  return new Promise((resolve) => {
    execFile(
      comando,
      argomenti,
      { timeout: attesa, windowsHide: true, maxBuffer: 8_000_000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } },
      (errore, uscita, errori) => resolve({ ok: !errore, uscita: String(uscita), errori: String(errori) })
    )
  })
}

let scheda: Promise<number | null> | null = null

/** Si legge solo dalle schede NVIDIA: per le altre si consiglia in base alla memoria. */
function memoriaVideo(): Promise<number | null> {
  if (process.platform === 'darwin') return Promise.resolve(null)
  scheda ??= esegui('nvidia-smi', ['--query-gpu=memory.total', '--format=csv,noheader,nounits'], 4000).then((esito) => {
    const mib = esito.ok ? Math.max(0, ...esito.uscita.split('\n').map(Number).filter(Number.isFinite)) : 0
    return mib ? mib / 1024 : null
  })
  return scheda
}

async function consigliato() {
  const videoGb = await memoriaVideo()
  const memoriaGb = totalmem() / 1024 ** 3
  return { memoriaGb, videoGb, modello: modelloConsigliato({ memoriaGb, videoGb, mac: process.platform === 'darwin' }) }
}

/** I Python installati sul computer, dal più probabile. */
function candidati(): [string, string[]][] {
  if (process.platform === 'win32') {
    // Appena installato non è ancora nel PATH di Fioca: si guarda anche dove finisce di solito.
    const base = join(process.env.LOCALAPPDATA || '', 'Programs', 'Python')
    const installati = existsSync(base)
      ? readdirSync(base)
          .filter((nome) => /^Python3\d+/.test(nome))
          .map((nome) => join(base, nome, 'python.exe'))
          .filter(existsSync)
          .reverse()
      : []
    return [['py', ['-3']], ...installati.map((file): [string, string[]] => [file, []]), ['python', []]]
  }
  if (process.platform !== 'darwin') return [['python3', []]]
  // Un'app aperta dal Finder non ha il PATH del Terminale. /usr/bin/python3 no: senza gli
  // strumenti di Apple apre una finestra di installazione, ed è comunque troppo vecchio.
  return [
    '/Library/Frameworks/Python.framework/Versions/Current/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3'
  ]
    .filter(existsSync)
    .map((file): [string, string[]] => [file, []])
}

async function pythonDiSistema(): Promise<[string, string[]] | null> {
  for (const [comando, prima] of candidati()) {
    const esito = await esegui(comando, [...prima, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'])
    if (esito.ok && versioneBasta(esito.uscita)) return [comando, prima]
  }
  return null
}

let ricerca: Ricerca | null = null
let preparando = false
let inControllo: Promise<Ricerca> | null = null

/** Più richieste insieme aspettano lo stesso controllo. */
function aggiornaRicerca(): Promise<Ricerca> {
  inControllo ??= controllaRicerca()
    .then((esito) => (ricerca = esito))
    .finally(() => (inControllo = null))
  return inControllo
}

async function controllaRicerca(): Promise<Ricerca> {
  const python = getSettings().pythonPath
  // A strumenti.py, oltre a Python, serve solo la libreria.
  if (python && existsSync(python) && (await esegui(python, ['-c', 'import ddgs'], 60_000)).ok) return { stato: 'pronta' }
  if (existsSync(pythonDiPartenza()) || (await pythonDiSistema())) return { stato: 'da-preparare' }
  return { stato: 'manca-python' }
}

function requisiti(): string {
  const base = app.isPackaged ? process.resourcesPath : app.getAppPath()
  return join(base, 'python', 'requirements.txt')
}

function nonRiuscita(frase: string, esito: Esito): Ricerca {
  const ultima = esito.errori.trim().split('\n').filter(Boolean).pop() || ''
  ricerca = { stato: 'da-preparare', errore: `${frase} ${ultima.slice(0, 200)}`.trim() }
  return ricerca
}

/** Crea il Python di Fioca, se non c'è, e ci mette la libreria. Non cancella niente. */
async function preparaRicerca(): Promise<Ricerca> {
  if (preparando) return { stato: 'da-preparare', inCorso: true }
  preparando = true
  try {
    const python = pythonDiPartenza()
    if (!existsSync(python)) {
      const sistema = await pythonDiSistema()
      if (!sistema) return (ricerca = { stato: 'manca-python' })
      const creato = await esegui(sistema[0], [...sistema[1], '-m', 'venv', dirname(dirname(python))], 180_000)
      if (!creato.ok) return nonRiuscita('Non riesco a creare la cartella di Python.', creato)
    }
    const messa = await esegui(python, ['-m', 'pip', 'install', '-r', requisiti()], 300_000)
    if (!messa.ok) return nonRiuscita('La libreria non si è installata.', messa)
    updateSettings({ pythonPath: python })
    pubblica({ type: 'risincronizza' })
    return await aggiornaRicerca()
  } finally {
    preparando = false
  }
}

let scaricamento: Scaricamento | null = null
let fermo: AbortController | null = null

/** Il modello diventa quello di partenza, anche nelle chat ancora vuote. */
async function usa(nome: string): Promise<void> {
  const settings = getSettings()
  const { modello } = await consigliato()
  const stringi = nome === modello.nome && modello.numCtx < settings.numCtx
  updateSettings({ defaultModel: nome, ...(stringi ? { numCtx: modello.numCtx } : {}) })
  for (const chat of getState().conversations) {
    if (chat.messages.length || chat.model === nome) continue
    chat.model = nome
    saveConversation(chat)
  }
  pubblica({ type: 'risincronizza' })
}

/** Lo spazio libero sul disco dei modelli di Ollama. `null` se non si riesce a sapere. */
async function spazioPerModelli(): Promise<number | null> {
  // Stesso posto su Mac e Windows, salvo OLLAMA_MODELS.
  let cartella = process.env.OLLAMA_MODELS || join(app.getPath('home'), '.ollama', 'models')
  // Al primo modello la cartella può non esserci ancora: vale il disco di quella sopra.
  while (!existsSync(cartella) && dirname(cartella) !== cartella) cartella = dirname(cartella)
  try {
    const disco = await statfs(cartella)
    return disco.bavail * disco.bsize
  } catch {
    return null
  }
}

const INTERROTTO = 'Lo scaricamento si è interrotto. Riprova: riparte da dove era.'

async function scaricaDaOllama(stato: Scaricamento, segnale: AbortSignal): Promise<void> {
  const radice = getSettings().ollamaUrl.replace(/\/+$/, '')
  const risposta = await fetch(`${radice}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: stato.nome, stream: true }),
    signal: segnale
  })
  if (!risposta.ok || !risposta.body) throw new Error(`Ollama non riesce a scaricarlo (${risposta.status}).`)
  const strati: Strati = new Map()
  const lettore = risposta.body.getReader()
  const testo = new TextDecoder()
  let resto = ''
  let finito = false
  let controllato = 0
  while (true) {
    const { value, done } = await lettore.read()
    resto += done ? '\n' : testo.decode(value, { stream: true })
    const righe = resto.split('\n')
    resto = righe.pop() || ''
    for (const riga of righe) {
      const esito = leggiRiga(strati, riga)
      if (esito.errore) throw new Error(`Scaricamento non riuscito: ${esito.errore.slice(0, 200)}`)
      if (esito.finito) finito = true
    }
    Object.assign(stato, somma(strati))
    // Quanto pesa lo dice solo Ollama, un pezzo alla volta: si guarda appena ne compare uno,
    // prima che arrivino i gigabyte. Quello già scaricato la volta prima non conta.
    if (stato.totale > controllato && ollamaQui(radice)) {
      controllato = stato.totale
      const rifiuto = mancaSpazio(await spazioPerModelli(), stato.totale - stato.fatto)
      if (rifiuto) {
        // Chiudere la richiesta ferma lo scaricamento anche dentro Ollama.
        await lettore.cancel().catch(() => undefined)
        throw new Error(rifiuto)
      }
    }
    if (done) break
  }
  if (!finito) throw new Error(INTERROTTO)
}

function scarica(nome: string): void {
  if (scaricamento && !scaricamento.finito && !scaricamento.errore) return
  if (!/^[\w.:/-]{1,120}$/.test(nome)) return
  const stato: Scaricamento = { nome, fatto: 0, totale: 0 }
  const controllo = new AbortController()
  scaricamento = stato
  fermo = controllo
  void scaricaDaOllama(stato, controllo.signal)
    .then(async () => {
      await usa(nome)
      stato.finito = true
    })
    .catch((error: unknown) => {
      if (controllo.signal.aborted) return
      const message = error instanceof Error ? error.message : String(error)
      stato.errore = /fetch failed|ECONNREFUSED/i.test(message)
        ? 'Ollama non risponde.'
        : // Così Node chiama una connessione caduta a metà, per esempio se Ollama si chiude.
          /terminated|ECONNRESET|other side closed/i.test(message)
          ? INTERROTTO
          : message
    })
}

function ferma(): void {
  fermo?.abort()
  scaricamento = null
}

async function prova(): Promise<EsitoProva> {
  if (rispostaInCorso()) return { ok: false, secondi: 0, errore: 'Il computer sta già scrivendo una risposta.' }
  const settings = getSettings()
  const inizio = Date.now()
  const secondi = () => Math.max(1, Math.round((Date.now() - inizio) / 1000))
  try {
    // Stesso num_ctx delle chat, così il modello resta caricato per la prima domanda vera.
    const risposta = await streamChat(
      { ...settings, think: false },
      settings.defaultModel,
      'Sei un assistente. Rispondi in italiano con una sola frase breve.',
      [{ role: 'user', content: 'Presentati.' }],
      null,
      { onContent: () => undefined, onThinking: () => undefined, signal: AbortSignal.timeout(300_000) }
    )
    const testo = risposta.content.trim()
    if (!testo) return { ok: false, secondi: secondi(), errore: 'Il modello non ha risposto niente.' }
    return { ok: true, secondi: secondi(), testo: testo.slice(0, 160) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      secondi: secondi(),
      errore: /abort|timeout/i.test(message) ? 'Dopo cinque minuti non ha ancora risposto.' : message
    }
  }
}

async function stato(ricontrolla = false): Promise<Preparazione> {
  const settings = getSettings()
  if (!preparando && (ricontrolla || !ricerca)) await aggiornaRicerca()
  const [status, computer] = await Promise.all([ollamaStatus(settings), consigliato()])
  const attuale = ricerca ?? { stato: 'da-preparare' as const }
  return {
    memoriaGb: computer.memoriaGb,
    videoGb: computer.videoGb,
    consigliato: computer.modello,
    // Un modello scritto senza etichetta in Ollama si chiama «:latest»: è lo stesso.
    status: installato(status.models, settings.defaultModel)
      ? { ...status, models: [...new Set([...status.models, settings.defaultModel])] }
      : status,
    modello: settings.defaultModel,
    scaricamento: scaricamento && { ...scaricamento },
    ricerca: preparando ? { ...attuale, inCorso: true, errore: undefined } : attuale,
    dispositivoVisto: dispositivoVisto()
  }
}

export const PREPARAZIONE: PreparazioneApi = {
  stato,
  scarica: async (nome) => scarica(String(nome)),
  ferma: async () => ferma(),
  usa: (nome) => usa(String(nome)),
  prova,
  preparaRicerca,
  primaVolta: async () => primaVolta(),
  sceltaFatta: async () => sceltaFatta()
}
