/**
 * What is needed to get started: Ollama, a model, the Python for web search.
 * ! Checked and fixed only from the window on the computer (see index.ts).
 */
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { statfs } from 'fs/promises'
import { totalmem } from 'os'
import { dirname, join } from 'path'
import { isInstalled, recommendedModel } from '../shared/recommendedModel'
import { isVersionEnough } from '../shared/python'
import { readPullLine, missingSpace, isLocalOllama, sumLayers, type Layers } from '../shared/download'
import type { TrialResult, SetupState, SetupApi, SearchSetup, DownloadProgress } from '../shared/types'
import { rispostaInCorso } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus, streamChat } from './ollama'
import { pythonDiPartenza } from './percorsi'
import { dispositivoVisto } from './remote'
import { getSettings, getState, primaVolta, saveConversation, sceltaFatta, updateSettings } from './store'

/** Outcome of an external command. */
type Esito = { ok: boolean; uscita: string; errori: string }

/**
 * Runs a command, never rejecting.
 *
 * @param comando - the executable
 * @param argomenti - its arguments
 * @param attesa - timeout in milliseconds
 * @returns success flag, stdout and stderr
 */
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

/** The video memory reading, done once. */
let scheda: Promise<number | null> | null = null

/**
 * Video memory, read only from NVIDIA cards: for the others the advice is based on RAM.
 *
 * @returns gigabytes, or null if unknown
 */
function memoriaVideo(): Promise<number | null> {
  if (process.platform === 'darwin') return Promise.resolve(null)
  scheda ??= esegui('nvidia-smi', ['--query-gpu=memory.total', '--format=csv,noheader,nounits'], 4000).then((esito) => {
    const mib = esito.ok ? Math.max(0, ...esito.uscita.split('\n').map(Number).filter(Number.isFinite)) : 0
    return mib ? mib / 1024 : null
  })
  return scheda
}

/**
 * This computer's memory and the model suggested for it.
 *
 * @returns RAM, video memory and the suggested model
 */
async function consigliato() {
  const videoGb = await memoriaVideo()
  const memoriaGb = totalmem() / 1024 ** 3
  return { memoriaGb, videoGb, modello: recommendedModel({ memoriaGb, videoGb, mac: process.platform === 'darwin' }) }
}

/**
 * The Pythons that may be installed, most likely first.
 *
 * @returns pairs of command and leading arguments
 */
function candidati(): [string, string[]][] {
  if (process.platform === 'win32') {
    // Just installed, it is not yet in Fioca's PATH: also look where it usually ends up.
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
  // An app opened from the Finder lacks the Terminal's PATH. Not /usr/bin/python3: without
  // Apple's tools it opens an installation window, and it is too old anyway.
  return [
    '/Library/Frameworks/Python.framework/Versions/Current/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3'
  ]
    .filter(existsSync)
    .map((file): [string, string[]] => [file, []])
}

/**
 * The first installed Python that is recent enough.
 *
 * @returns command and arguments, or null
 */
async function pythonDiSistema(): Promise<[string, string[]] | null> {
  for (const [comando, prima] of candidati()) {
    const esito = await esegui(comando, [...prima, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'])
    if (esito.ok && isVersionEnough(esito.uscita)) return [comando, prima]
  }
  return null
}

/** Last known state of web search, whether it is being set up, and the check in progress. */
let ricerca: SearchSetup | null = null
let preparando = false
let inControllo: Promise<SearchSetup> | null = null

/**
 * Checks web search again. Simultaneous requests wait for the same check.
 *
 * @returns the new state
 */
function aggiornaRicerca(): Promise<SearchSetup> {
  inControllo ??= controllaRicerca()
    .then((esito) => (ricerca = esito))
    .finally(() => (inControllo = null))
  return inControllo
}

/**
 * Tells whether web search is ready, can be set up, or lacks Python.
 *
 * @returns the state
 */
async function controllaRicerca(): Promise<SearchSetup> {
  const python = getSettings().pythonPath
  // Besides Python, strumenti.py only needs the library.
  if (python && existsSync(python) && (await esegui(python, ['-c', 'import ddgs'], 60_000)).ok) return { stato: 'pronta' }
  if (existsSync(pythonDiPartenza()) || (await pythonDiSistema())) return { stato: 'da-preparare' }
  return { stato: 'manca-python' }
}

/**
 * The list of Python libraries shipped with the app.
 *
 * @returns the path of requirements.txt
 */
function requisiti(): string {
  const base = app.isPackaged ? process.resourcesPath : app.getAppPath()
  return join(base, 'python', 'requirements.txt')
}

/**
 * Records a failed setup, adding the last line of the error output.
 *
 * @param frase - what failed
 * @param esito - the command's outcome
 * @returns the state to show
 */
function nonRiuscita(frase: string, esito: Esito): SearchSetup {
  const ultima = esito.errori.trim().split('\n').filter(Boolean).pop() || ''
  ricerca = { stato: 'da-preparare', errore: `${frase} ${ultima.slice(0, 200)}`.trim() }
  return ricerca
}

/**
 * Creates Fioca's Python, if missing, and installs the library into it. Deletes nothing.
 *
 * @returns the resulting state
 */
async function preparaRicerca(): Promise<SearchSetup> {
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

/** The model download in progress, and what stops it. */
let scaricamento: DownloadProgress | null = null
let fermo: AbortController | null = null

/**
 * Makes a model the default, also for chats still empty. For the suggested model the context
 * is reduced if it needs less.
 *
 * @param nome - the model
 */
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

/**
 * Free space on the disk holding Ollama's models.
 *
 * @returns bytes, or `null` if it cannot be known
 */
async function spazioPerModelli(): Promise<number | null> {
  // Same place on Mac and Windows, unless OLLAMA_MODELS says otherwise.
  let cartella = process.env.OLLAMA_MODELS || join(app.getPath('home'), '.ollama', 'models')
  // At the first model the folder may not exist yet: the disk of the one above counts.
  while (!existsSync(cartella) && dirname(cartella) !== cartella) cartella = dirname(cartella)
  try {
    const disco = await statfs(cartella)
    return disco.bavail * disco.bsize
  } catch {
    return null
  }
}

/** Message for a download cut short; retrying resumes it. */
const INTERROTTO = 'Lo scaricamento si è interrotto. Riprova: riparte da dove era.'

/**
 * Downloads a model through Ollama, updating the progress as it goes and stopping if the
 * disk is too full.
 *
 * @param stato - progress, modified in place
 * @param segnale - aborts the download
 * @throws with a readable message on failure
 */
async function scaricaDaOllama(stato: DownloadProgress, segnale: AbortSignal): Promise<void> {
  const radice = getSettings().ollamaUrl.replace(/\/+$/, '')
  const risposta = await fetch(`${radice}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: stato.nome, stream: true }),
    signal: segnale
  })
  if (!risposta.ok || !risposta.body) throw new Error(`Ollama non riesce a scaricarlo (${risposta.status}).`)
  const strati: Layers = new Map()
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
      const esito = readPullLine(strati, riga)
      if (esito.errore) throw new Error(`Scaricamento non riuscito: ${esito.errore.slice(0, 200)}`)
      if (esito.finito) finito = true
    }
    Object.assign(stato, sumLayers(strati))
    // Only Ollama knows the size, one layer at a time: check as soon as one appears, before the
    // gigabytes arrive. What was downloaded last time does not count.
    if (stato.totale > controllato && isLocalOllama(radice)) {
      controllato = stato.totale
      const rifiuto = missingSpace(await spazioPerModelli(), stato.totale - stato.fatto)
      if (rifiuto) {
        // Closing the request stops the download inside Ollama too.
        await lettore.cancel().catch(() => undefined)
        throw new Error(rifiuto)
      }
    }
    if (done) break
  }
  if (!finito) throw new Error(INTERROTTO)
}

/**
 * Starts a download in the background, unless one is already running or the name is invalid.
 *
 * @param nome - the model to download
 */
function scarica(nome: string): void {
  if (scaricamento && !scaricamento.finito && !scaricamento.errore) return
  if (!/^[\w.:/-]{1,120}$/.test(nome)) return
  const stato: DownloadProgress = { nome, fatto: 0, totale: 0 }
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
        : // This is what Node calls a connection dropped halfway, e.g. if Ollama closes.
          /terminated|ECONNRESET|other side closed/i.test(message)
          ? INTERROTTO
          : message
    })
}

/** Stops the download and forgets it. */
function ferma(): void {
  fermo?.abort()
  scaricamento = null
}

/**
 * Asks the default model for one sentence, to show that it works.
 *
 * @returns the sentence and the seconds taken, or why it failed
 */
async function prova(): Promise<TrialResult> {
  if (rispostaInCorso()) return { ok: false, secondi: 0, errore: 'Il computer sta già scrivendo una risposta.' }
  const settings = getSettings()
  const inizio = Date.now()
  /** Seconds since the test started, at least 1. */
  const secondi = () => Math.max(1, Math.round((Date.now() - inizio) / 1000))
  try {
    // Same num_ctx as the chats, so the model stays loaded for the first real question.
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

/**
 * The whole checklist as the window shows it.
 *
 * @param ricontrolla - check web search again instead of using the last result
 * @returns computer, model, download, search and devices
 */
async function stato(ricontrolla = false): Promise<SetupState> {
  const settings = getSettings()
  if (!preparando && (ricontrolla || !ricerca)) await aggiornaRicerca()
  const [status, computer] = await Promise.all([ollamaStatus(settings), consigliato()])
  const attuale = ricerca ?? { stato: 'da-preparare' as const }
  return {
    memoriaGb: computer.memoriaGb,
    videoGb: computer.videoGb,
    consigliato: computer.modello,
    // A model written without a tag is called «:latest» in Ollama: it is the same one.
    status: isInstalled(status.models, settings.defaultModel)
      ? { ...status, models: [...new Set([...status.models, settings.defaultModel])] }
      : status,
    modello: settings.defaultModel,
    scaricamento: scaricamento && { ...scaricamento },
    ricerca: preparando ? { ...attuale, inCorso: true, errore: undefined } : attuale,
    dispositivoVisto: dispositivoVisto()
  }
}

/** The operations the window can call over IPC; they are not in `operations.ts` on purpose. */
export const PREPARAZIONE: SetupApi = {
  stato,
  scarica: async (nome) => scarica(String(nome)),
  ferma: async () => ferma(),
  usa: (nome) => usa(String(nome)),
  prova,
  preparaRicerca,
  primaVolta: async () => primaVolta(),
  sceltaFatta: async () => sceltaFatta()
}
