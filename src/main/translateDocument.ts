/**
 * Translates a whole Word file or PDF, a few paragraphs at a time, with the model of every day. It can be stopped, and
 * the same file picked again goes on from where it was, also after a restart.
 *
 * ! Only from the window (IPC): the file is picked and saved with the dialogs of the system, and never written over. Only
 * with a model that stays here. What is done so far waits in a file locked with the key of this computer.
 */
import { createHash } from 'node:crypto'
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, type WebContents } from 'electron'
import { languageOf } from '../shared/faceToFace'
import { FILE_MAX, TRANSLATE_CHARS_MAX, TRANSLATE_KEEP_DAYS } from '../shared/limits'
import { docxFromMarkdown } from '../shared/office/docxWrite'
import { docxTexts, docxWithTexts } from '../shared/office/docxTranslate'
import { isLockedPdf } from '../shared/pdfPassword'
import { pdfMarkdown } from '../shared/pdfLayout'
import type { DoubtfulPiece, TranslateProblem, TranslateState } from '../shared/translate/api'
import { markdownTexts, markdownWithTexts } from '../shared/translate/markdown'
import {
  answerSchema,
  partJson,
  readAnswer,
  translatePrompt,
  translationParts,
  whatChanged
} from '../shared/translate/units'
import { isObject, isText } from '../shared/validate'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { computerTexts } from './language'
import { askOnce } from './ollama'
import { askPdfPassword } from './pdfPassword'
import { pdfPlaced } from './pdfText'
import { readScannedPdf } from './scannedPdfText'
import { forgetSealed, readSealed, writeSealed } from './storage/sealedFile'
import { getSettings } from './store'

/** Where what is done so far waits. */
const FILE = 'translation.bin'
/** How long a request may take: the first one also waits for the model to load. */
const PART_TIMEOUT_MS = 5 * 60_000
/** How often it looks whether an answer of the chat is over: the chat comes first. */
const WAIT_MS = 700
const DOUBTS_SHOWN = 30

/** The document being translated. `markdown` is the text of a PDF; a Word file is changed in place. */
type Job = {
  path: string
  bytes: Uint8Array
  mark: string
  markdown?: string
  texts: string[]
  whole: string
  done: Map<string, string>
}

let job: Job | null = null
let state: TranslateState = { phase: 'none', name: '', language: '', total: 0, done: 0, doubts: [], doubtful: 0 }
let running: AbortController | null = null
let watcher: WebContents | null = null

/** Changes what the window sees. */
function tell(part: Partial<TranslateState>): TranslateState {
  state = { ...state, ...part }
  if (watcher && !watcher.isDestroyed()) watcher.send('translate:state', state)
  return state
}

/** The paragraphs that should be looked at. */
function doubtsOf({ texts, whole, done }: Job): Pick<TranslateState, 'doubts' | 'doubtful'> {
  const all = texts.flatMap((source): DoubtfulPiece[] => {
    const translated = done.get(source)
    const why = translated === undefined ? null : whatChanged(source, translated, whole)
    return why ? [{ source, translated: translated ?? '', why }] : []
  })
  return { doubts: all.slice(0, DOUBTS_SHOWN), doubtful: all.length }
}

/** What was left halfway for this file: its language and the paragraphs done. */
function leftOver(mark: string): { language: string; done: Map<string, string> } | null {
  try {
    const saved: unknown = JSON.parse(readSealed(FILE) ?? 'null')
    if (!isObject(saved) || saved.mark !== mark || !languageOf(saved.language) || !Array.isArray(saved.done))
      return null
    if (Date.now() - Number(saved.at) > TRANSLATE_KEEP_DAYS * 86_400_000) return null
    const pairs = saved.done.filter((pair): pair is [string, string] => Array.isArray(pair) && pair.every(isText))
    return { language: saved.language as string, done: new Map(pairs) }
  } catch {
    return null
  }
}

/** Keeps what is done so far. */
const keep = ({ mark, done }: Job): boolean =>
  writeSealed(FILE, JSON.stringify({ mark, language: state.language, at: Date.now(), done: [...done] }))

/** Reads a file: its paragraphs, and for a PDF its text with titles, lists and tables. */
async function read(
  path: string,
  window: WebContents
): Promise<Pick<Job, 'bytes' | 'texts' | 'markdown'> | TranslateProblem> {
  let locked = false
  try {
    if (statSync(path).size > FILE_MAX) return 'tooLong'
    const bytes = new Uint8Array(readFileSync(path))
    if (extname(path).toLowerCase() === '.docx') return { bytes, texts: await docxTexts(bytes) }
    const pages = await pdfPlaced(bytes, async (wrong) => {
      const password = await askPdfPassword(window, basename(path), wrong)
      locked = password === null
      return password
    })
    // A scan has no words of its own: on the Mac they are read from its pictures, a paragraph a line.
    const markdown = pdfMarkdown(pages) || ((await readScannedPdf(path)) ?? '').replace(/^\[pagina \d+\]$/gm, '').trim()
    return { bytes, markdown, texts: markdownTexts(markdown) }
  } catch (error) {
    return locked || isLockedPdf(error) ? 'locked' : 'unreadable'
  }
}

/**
 * Lets the person pick a file, and reads it. One that was left halfway comes back where it was.
 *
 * @param window - who asks
 * @returns what the window should show
 */
async function pick(window: WebContents): Promise<TranslateState> {
  watcher = window
  if (running) return state
  const words = computerTexts().translate
  const options = {
    title: words.pickTitle,
    properties: ['openFile'] as 'openFile'[],
    filters: [{ name: words.pickFilter, extensions: ['docx', 'pdf'] }],
    defaultPath: app.getPath('documents')
  }
  const parent = BrowserWindow.fromWebContents(window)
  const picked = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  const path = picked.filePaths[0]
  if (picked.canceled || !path) return state
  const found = await read(path, window)
  const empty = { language: '', total: 0, done: 0, doubts: [], doubtful: 0, name: basename(path) }
  job = null
  if (isText(found)) return tell({ ...empty, phase: 'none', problem: found })
  const whole = found.texts.join('\n')
  if (!found.texts.length) return tell({ ...empty, phase: 'none', problem: 'noText' })
  if (whole.length > TRANSLATE_CHARS_MAX) return tell({ ...empty, phase: 'none', problem: 'tooLong' })
  const mark = createHash('sha256').update(found.bytes).digest('hex')
  const before = leftOver(mark)
  job = { ...found, path, mark, whole, done: before?.done ?? new Map() }
  const done = job.texts.filter((text) => job?.done.has(text)).length
  return tell({
    ...empty,
    ...doubtsOf(job),
    problem: undefined,
    phase: !before ? 'ready' : done === job.texts.length ? 'done' : 'stopped',
    language: before?.language ?? '',
    total: job.texts.length,
    done
  })
}

/** Asks for one group. A paragraph with something wrong is asked once more, alone; the better of the two is kept. */
async function translatePart(part: string[], current: Job, signal: AbortSignal): Promise<(string | null)[]> {
  const settings = getSettings()
  const prompt = translatePrompt(languageOf(state.language)?.italian ?? '')
  const ask = async (texts: string[]) => {
    const limit = AbortSignal.any([signal, AbortSignal.timeout(PART_TIMEOUT_MS)])
    const raw = await askOnce(
      settings,
      settings.defaultModel,
      prompt,
      partJson(texts),
      limit,
      answerSchema(texts.length)
    )
    return readAnswer(raw, texts.length)
  }
  const answers = await ask(part)
  // Nothing at all: the model is off, and asking for each one would only take longer to say so.
  if (answers.every((answer) => answer === null)) return answers
  for (const [index, source] of part.entries()) {
    if (part.length === 1 || !whatChanged(source, answers[index] ?? '', current.whole)) continue
    const [again] = await ask([source])
    if (again && (answers[index] === null || !whatChanged(source, again, current.whole))) answers[index] = again
  }
  return answers
}

/** Goes on until the end, or until it is stopped. The answers of the chat come first. */
async function run(current: Job, controller: AbortController): Promise<void> {
  const { signal } = controller
  try {
    for (const part of translationParts(current.texts.filter((text) => !current.done.has(text)))) {
      while (replyInProgress() && !signal.aborted) await new Promise((next) => setTimeout(next, WAIT_MS))
      if (signal.aborted) return
      const answers = await translatePart(part, current, signal)
      if (signal.aborted) return
      if (answers.every((answer) => answer === null)) return void tell({ phase: 'stopped', problem: 'model' })
      // What is still missing is written down as empty: it is told, and in the file the original stays.
      part.forEach((source, index) => current.done.set(source, answers[index] ?? ''))
      keep(current)
      tell({ done: current.texts.filter((text) => current.done.has(text)).length, ...doubtsOf(current) })
    }
    tell({ phase: 'done' })
  } catch {
    if (!signal.aborted) tell({ phase: 'stopped', problem: 'model' })
  } finally {
    if (running === controller) running = null
  }
}

/**
 * Starts, or goes on.
 *
 * @param language - the id of the language, not trusted
 * @returns what the window should show
 */
async function start(language: unknown): Promise<TranslateState> {
  const known = languageOf(language)
  if (!job || running || !known) return state
  const controller = new AbortController()
  running = controller
  if (await externalDestination(getSettings().defaultModel)) {
    running = null
    return tell({ problem: 'online' })
  }
  // Another language starts from the beginning.
  if (state.language !== known.id) job.done.clear()
  const done = job.texts.filter((text) => job?.done.has(text)).length
  tell({ phase: 'running', language: known.id, problem: undefined, done, ...doubtsOf(job) })
  void run(job, controller)
  return state
}

/** Stops at once: the group being translated is asked again next time. */
function stop(): TranslateState {
  running?.abort()
  running = null
  return state.phase === 'running' ? tell({ phase: 'stopped' }) : state
}

/**
 * Saves the translation as a Word file.
 *
 * @param window - who asks
 * @returns where it is, or that it was not saved
 */
async function save(window: WebContents): Promise<{ ok: boolean; path?: string; canceled?: boolean }> {
  const language = languageOf(state.language)
  if (!job || !language || state.phase !== 'done') return { ok: false }
  const { path: original, bytes, markdown, done } = job
  const name = `${basename(original, extname(original))} (${language.name}).docx`
  const options = {
    title: computerTexts().translate.saveTitle,
    defaultPath: join(dirname(original), name),
    filters: [{ name: 'Word', extensions: ['docx'] }]
  }
  const parent = BrowserWindow.fromWebContents(window)
  const picked = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (picked.canceled || !picked.filePath) return { ok: false, canceled: true }
  const path = /\.docx$/i.test(picked.filePath) ? picked.filePath : `${picked.filePath}.docx`
  // ! Never over the original, even if that is the file picked.
  if (resolve(path) === resolve(original)) return { ok: false }
  try {
    // One that was not translated stays in its language: better than a hole in the document.
    const texts = new Map([...done].filter(([, text]) => text))
    writeFileSync(
      path,
      markdown === undefined ? await docxWithTexts(bytes, texts) : docxFromMarkdown(markdownWithTexts(markdown, texts))
    )
    forgetSealed(FILE)
    return { ok: true, path }
  } catch {
    return { ok: false }
  }
}

ipcMain.handle('translate:state', (event) => {
  watcher = event.sender
  return state
})
ipcMain.handle('translate:pick', (event) => pick(event.sender))
ipcMain.handle('translate:start', (_event, language: unknown) => start(language))
ipcMain.handle('translate:stop', () => stop())
ipcMain.handle('translate:save', (event) => save(event.sender))
