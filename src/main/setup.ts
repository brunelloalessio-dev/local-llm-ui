/**
 * What is needed to get started: Ollama, a model, the Python for web search.
 * ! Checked and fixed only from the window on the computer (see index.ts).
 */
import { searchHub } from './hubSearch'
import { quickTrial } from './modelTrial'
import { app } from 'electron'
import { execFile } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { totalmem } from 'os'
import { dirname, join } from 'path'
import { findLocalServers } from './localServers'
import { deleteModel, listModels, spaceForModels } from './modelList'
import { isInstalled, recommendedModel } from '../shared/recommendedModel'
import { isVersionEnough } from '../shared/python'
import { readPullLine, missingSpace, isLocalOllama, sumLayers, type Layers } from '../shared/download'
import { validModelName } from '../shared/modelCatalog'
import type { TrialResult, SetupState, SetupApi, SearchSetup, DownloadProgress } from '../shared/types'
import { replyInProgress } from './chat'
import { publish } from './eventStream'
import { ollamaStatus, streamChat } from './ollama'
import { defaultPython } from './paths'
import { calendarAccess } from './calendar'
import { deviceSeen } from './remote'
import { openOllamaApp, ollamaAppPath } from './ollamaApp'
import { getSettings, getState, isFirstRun, saveConversation, markChosen, updateSettings } from './store'
import { computerTexts } from './language'

/** Outcome of an external command. */
export type RunResult = { ok: boolean; uscita: string; errori: string }

/**
 * Runs a command, never rejecting.
 *
 * @param command - the executable
 * @param args - its arguments
 * @param timeout - timeout in milliseconds
 * @returns success flag, stdout and stderr
 */
export function run(command: string, args: string[], timeout = 20_000): Promise<RunResult> {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      { timeout: timeout, windowsHide: true, maxBuffer: 8_000_000, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } },
      (error, stdout, stderr) => resolve({ ok: !error, uscita: String(stdout), errori: String(stderr) })
    )
  })
}

/** The video memory reading, done once. */
let videoCard: Promise<number | null> | null = null

/**
 * Video memory, read only from NVIDIA cards: for the others the advice is based on RAM.
 *
 * @returns gigabytes, or null if unknown
 */
export function videoMemory(): Promise<number | null> {
  if (process.platform === 'darwin') return Promise.resolve(null)
  videoCard ??= run('nvidia-smi', ['--query-gpu=memory.total', '--format=csv,noheader,nounits'], 4000).then(
    (result) => {
      const mib = result.ok ? Math.max(0, ...result.uscita.split('\n').map(Number).filter(Number.isFinite)) : 0
      return mib ? mib / 1024 : null
    }
  )
  return videoCard
}

/**
 * This computer's memory and the model suggested for it.
 *
 * @returns RAM, video memory and the suggested model
 */
async function recommended() {
  const videoGb = await videoMemory()
  const memoriaGb = totalmem() / 1024 ** 3
  return { memoriaGb, videoGb, modello: recommendedModel({ memoriaGb, videoGb, mac: process.platform === 'darwin' }) }
}

/**
 * The Pythons that may be installed, most likely first.
 *
 * @returns pairs of command and leading arguments
 */
function pythonCandidates(): [string, string[]][] {
  if (process.platform === 'win32') {
    // Just installed, it is not yet in Fioca's PATH: also look where it usually ends up.
    const base = join(process.env.LOCALAPPDATA || '', 'Programs', 'Python')
    const installed = existsSync(base)
      ? readdirSync(base)
          .filter((name) => /^Python3\d+/.test(name))
          .map((name) => join(base, name, 'python.exe'))
          .filter(existsSync)
          .reverse()
      : []
    return [['py', ['-3']], ...installed.map((file): [string, string[]] => [file, []]), ['python', []]]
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
export async function systemPython(): Promise<[string, string[]] | null> {
  for (const [command, prefix] of pythonCandidates()) {
    const result = await run(command, [...prefix, '-c', 'import sys; print("%d.%d" % sys.version_info[:2])'])
    if (result.ok && isVersionEnough(result.uscita)) return [command, prefix]
  }
  return null
}

/** Last known state of web search, whether it is being set up, and the check in progress. */
let search: SearchSetup | null = null
let preparing = false
let checking: Promise<SearchSetup> | null = null

/**
 * Checks web search again. Simultaneous requests wait for the same check.
 *
 * @returns the new state
 */
function refreshSearch(): Promise<SearchSetup> {
  checking ??= checkSearch()
    .then((result) => (search = result))
    .finally(() => (checking = null))
  return checking
}

/**
 * Tells whether web search is ready, can be set up, or lacks Python.
 *
 * @returns the state
 */
async function checkSearch(): Promise<SearchSetup> {
  const python = getSettings().pythonPath
  // Besides Python, search_tools.py only needs the library.
  if (python && existsSync(python) && (await run(python, ['-c', 'import ddgs'], 60_000)).ok) return { stato: 'pronta' }
  if (existsSync(defaultPython()) || (await systemPython())) return { stato: 'da-preparare' }
  return { stato: 'manca-python' }
}

/**
 * The list of Python libraries shipped with the app.
 *
 * @returns the path of requirements.txt
 */
function requirementsPath(): string {
  const base = app.isPackaged ? process.resourcesPath : app.getAppPath()
  return join(base, 'python', 'requirements.txt')
}

/**
 * Records a failed setup, adding the last line of the error output.
 *
 * @param sentence - what failed
 * @param result - the command's outcome
 * @returns the state to show
 */
function failed(sentence: string, result: RunResult): SearchSetup {
  const lastLine = result.errori.trim().split('\n').filter(Boolean).pop() || ''
  search = { stato: 'da-preparare', errore: `${sentence} ${lastLine.slice(0, 200)}`.trim() }
  return search
}

/**
 * Creates Fioca's Python, if missing, and installs the library into it. Deletes nothing.
 *
 * @returns the resulting state
 */
async function prepareSearch(): Promise<SearchSetup> {
  if (preparing) return { stato: 'da-preparare', inCorso: true }
  preparing = true
  try {
    const python = defaultPython()
    if (!existsSync(python)) {
      const system = await systemPython()
      if (!system) return (search = { stato: 'manca-python' })
      const created = await run(system[0], [...system[1], '-m', 'venv', dirname(dirname(python))], 180_000)
      if (!created.ok) return failed(computerTexts().checklist.cannotCreatePython, created)
    }
    const installation = await run(python, ['-m', 'pip', 'install', '-r', requirementsPath()], 300_000)
    if (!installation.ok) return failed(computerTexts().checklist.libraryFailed, installation)
    updateSettings({ pythonPath: python })
    publish({ type: 'risincronizza' })
    return await refreshSearch()
  } finally {
    preparing = false
  }
}

/** The model download in progress, and what stops it. */
let download: DownloadProgress | null = null
let downloadAbort: AbortController | null = null

/**
 * Makes a model the default, also for chats still empty. For the suggested model the context
 * is reduced if it needs less.
 *
 * @param name - the model
 */
async function useModel(name: string): Promise<void> {
  const settings = getSettings()
  const { modello: model } = await recommended()
  const shrink = name === model.nome && model.numCtx < settings.numCtx
  updateSettings({ defaultModel: name, ...(shrink ? { numCtx: model.numCtx } : {}) })
  for (const chat of getState().conversations) {
    if (chat.messages.length || chat.model === name) continue
    chat.model = name
    saveConversation(chat)
  }
  publish({ type: 'risincronizza' })
}

/** Message for a download cut short; retrying resumes it. */
const interrupted = (): string => computerTexts().checklist.downloadInterrupted

/**
 * Downloads a model through Ollama, updating the progress as it goes and stopping if the
 * disk is too full.
 *
 * @param progress - what is shown on screen, modified in place
 * @param signal - aborts the download
 * @throws with a readable message on failure
 */
async function pullFromOllama(progress: DownloadProgress, signal: AbortSignal): Promise<void> {
  const root = getSettings().ollamaUrl.replace(/\/+$/, '')
  const response = await fetch(`${root}/api/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: progress.nome, stream: true }),
    signal: signal
  })
  if (!response.ok || !response.body) throw new Error(computerTexts().checklist.cannotDownload(response.status))
  const layers: Layers = new Map()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let rest = ''
  let finished = false
  let checkedTotal = 0
  while (true) {
    const { value, done } = await reader.read()
    rest += done ? '\n' : decoder.decode(value, { stream: true })
    const lines = rest.split('\n')
    rest = lines.pop() || ''
    for (const line of lines) {
      const result = readPullLine(layers, line)
      if (result.errore) throw new Error(computerTexts().checklist.downloadFailed(result.errore.slice(0, 200)))
      if (result.finito) finished = true
    }
    Object.assign(progress, sumLayers(layers))
    // Only Ollama knows the size, one layer at a time: check as soon as one appears, before the
    // gigabytes arrive. What was downloaded last time does not count.
    if (progress.totale > checkedTotal && isLocalOllama(root)) {
      checkedTotal = progress.totale
      const refusal = missingSpace(await spaceForModels(), progress.totale - progress.fatto, computerTexts().errors)
      if (refusal) {
        // Closing the request stops the download inside Ollama too.
        await reader.cancel().catch(() => undefined)
        throw new Error(refusal)
      }
    }
    if (done) break
  }
  if (!finished) throw new Error(interrupted())
}

/**
 * Starts a download in the background, unless one is already running or the name is invalid.
 *
 * @param name - the model to download
 * @param downloadOnly - only download it: the model of new chats stays the same (the model menu's «Download»)
 */
function startDownload(name: string, downloadOnly = false): void {
  if (download && !download.finito && !download.errore) return
  if (!validModelName(name)) return
  const progress: DownloadProgress = { nome: name, fatto: 0, totale: 0 }
  const controller = new AbortController()
  download = progress
  downloadAbort = controller
  void pullFromOllama(progress, controller.signal)
    .then(async () => {
      if (!downloadOnly) await useModel(name)
      progress.finito = true
    })
    .catch((error: unknown) => {
      if (controller.signal.aborted) return
      const message = error instanceof Error ? error.message : String(error)
      progress.errore = /fetch failed|ECONNREFUSED/i.test(message)
        ? computerTexts().checklist.ollamaSilent
        : // This is what Node calls a connection dropped halfway, e.g. if Ollama closes.
          /terminated|ECONNRESET|other side closed/i.test(message)
          ? interrupted()
          : message
    })
}

/** Stops the download and forgets it. */
function stopDownload(): void {
  downloadAbort?.abort()
  download = null
}

/**
 * Asks the default model for one sentence, to show that it works.
 *
 * @returns the sentence and the seconds taken, or why it failed
 */
async function tryModel(): Promise<TrialResult> {
  if (replyInProgress()) return { ok: false, secondi: 0, errore: computerTexts().checklist.alreadyWriting }
  const settings = getSettings()
  const start = Date.now()
  /** Seconds since the test started, at least 1. */
  const seconds = () => Math.max(1, Math.round((Date.now() - start) / 1000))
  try {
    // Same num_ctx as the chats, so the model stays loaded for the first real question.
    const response = await streamChat(
      { ...settings, think: false },
      settings.defaultModel,
      computerTexts().checklist.trialSystem,
      [{ role: 'user', content: computerTexts().checklist.trialQuestion }],
      null,
      { onContent: () => undefined, onThinking: () => undefined, signal: AbortSignal.timeout(300_000) }
    )
    const decoder = response.content.trim()
    if (!decoder) return { ok: false, secondi: seconds(), errore: computerTexts().checklist.saidNothing }
    return { ok: true, secondi: seconds(), testo: decoder.slice(0, 160) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      secondi: seconds(),
      errore: /abort|timeout/i.test(message) ? computerTexts().checklist.fiveMinutes : message
    }
  }
}

/**
 * The whole checklist as the window shows it.
 *
 * @param recheck - check web search again instead of using the last result
 * @returns computer, model, download, search and devices
 */
async function setupState(recheck = false): Promise<SetupState> {
  const settings = getSettings()
  if (!preparing && (recheck || !search)) await refreshSearch()
  const [status, computer, access] = await Promise.all([ollamaStatus(settings), recommended(), calendarAccess(recheck)])
  const current = search ?? { stato: 'da-preparare' as const }
  return {
    memoriaGb: computer.memoriaGb,
    videoGb: computer.videoGb,
    consigliato: computer.modello,
    // A model written without a tag is called «:latest» in Ollama: it is the same one.
    status: isInstalled(status.models, settings.defaultModel)
      ? { ...status, models: [...new Set([...status.models, settings.defaultModel])] }
      : status,
    modello: settings.defaultModel,
    scaricamento: download && { ...download },
    ricerca: preparing ? { ...current, inCorso: true, errore: undefined } : current,
    dispositivoVisto: deviceSeen(),
    ollamaInstalled: ollamaAppPath() !== null,
    mac: process.platform === 'darwin',
    appleSilicon: process.platform === 'darwin' && process.arch === 'arm64',
    access
  }
}

/** The operations the window can call over IPC; they are not in `operations.ts` on purpose. */
export const SETUP: SetupApi = {
  stato: setupState,
  scarica: async (name, downloadOnly) => startDownload(String(name), downloadOnly === true),
  ferma: async () => stopDownload(),
  usa: (name) => useModel(String(name)),
  prova: tryModel,
  preparaRicerca: prepareSearch,
  primaVolta: async () => isFirstRun(),
  sceltaFatta: async () => markChosen(),
  trovaServer: findLocalServers,
  modelli: listModels,
  cercaModelli: (text) => searchHub(String(text)),
  eliminaModello: deleteModel,
  provaStrumenti: (name) => quickTrial(String(name)),
  apriOllama: openOllamaApp
}
