/**
 * «Smista i Download»: lists the files of a folder the person picked, has the model say what they are, and moves those
 * with a tick.
 *
 * ! Only from the window (IPC, never `operations.ts`): no other device sees the name of a file, or can have one moved.
 * ! The window sends back only which files: where they go is what was proposed here. Both folders are picked with the
 * dialog of the system, and every place is checked again, links included, right before a file goes there. Only a model on
 * this computer reads them. Nothing is deleted, and nothing is written over (`tidyMoves.ts`).
 */
import { createHash } from 'node:crypto'
import { createReadStream, mkdirSync, readdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, parse, relative, resolve, sep } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, type WebContents } from 'electron'
import { projectModel } from '../shared/notebooks'
import {
  TIDY_ASK_FILES,
  TIDY_FILES_MAX,
  TIDY_FRESH_MS,
  TIDY_PDF_PAGES,
  TIDY_TEXT_MAX,
  TIDY_TIMEOUT_MS
} from '../shared/limits'
import {
  folderChoices,
  isCopyName,
  isOldInstaller,
  isPassing,
  TIDY_ASIDE,
  TIDY_SYSTEM,
  tidyAnswer,
  tidyQuestion,
  tidySchema,
  type TidyItem,
  type TidyMoved,
  type TidyPaper,
  type TidyProblem,
  type TidyState,
  type TidyUndone
} from '../shared/tidy'
import { insideRepo } from './coding/confine'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { readOneFile } from './folderRead'
import { computerLanguage, computerTexts } from './language'
import { askOnce } from './ollama'
import { getSettings } from './store'
import {
  forgetJournal,
  freeFile,
  moveOne,
  pendingMoves,
  planMove,
  readJournal,
  statOf,
  TwiceError,
  undoMoves,
  writeJournal,
  type PlannedMove
} from './tidyMoves'

/** A file as it was when it was listed. */
type Listed = { id: number; name: string; path: string; size: bigint; changed: number }

let from = ''
let to = ''
let files: Listed[] = []
let more = 0
let items: TidyItem[] = []
let reading: AbortController | null = null
/** Files are moving, or going back: nothing else starts meanwhile. */
let moving = false

/** What has no words to read: asking would only take time. */
const SILENT =
  /\.(?:jpe?g|png|gif|webp|heic|tiff?|bmp|svg|m4a|mp3|wav|aac|aiff?|caf|opus|og[ga]|mp4|mov|m4v|avi|mkv|webm|zip|rar|7z|gz|tar|dmg|pkg|iso|exe|msi)$/i

/**
 * Whether a folder holds more than somebody's files: a whole disk, the home, the folders of the system or of the apps.
 * Its files are not to be sorted.
 */
function tooWide(path: string): boolean {
  const home = resolve(homedir())
  if (path === parse(path).root || path === home || home.startsWith(path + sep)) return true
  const system = [
    '/System',
    '/Library',
    '/Applications',
    '/usr',
    '/bin',
    '/etc',
    '/private/etc',
    '/opt',
    join(home, 'Library')
  ]
  const windows = [
    process.env.SystemRoot,
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.APPDATA,
    process.env.LOCALAPPDATA
  ]
  // The clouds of the Mac are inside the Library, and hold the files of a person.
  const cloud = [join(home, 'Library', 'Mobile Documents'), join(home, 'Library', 'CloudStorage')]
  if (process.platform === 'darwin' && cloud.some((one) => path.startsWith(one + sep))) return false
  const kept = [...(process.platform === 'win32' ? windows : system), app.getPath('userData')].filter(
    (one): one is string => Boolean(one)
  )
  return (
    kept.some((one) => {
      const away = relative(one, path)
      return away === '' || (!away.startsWith('..') && !parse(away).root)
    }) || /\.app(?:\/|$)/i.test(path)
  )
}

/** Lists the ordinary files of the folder: no folders, no links, nothing hidden or still arriving. */
function list(): void {
  const now = Date.now()
  const found: Listed[] = []
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (!entry.isFile() || isPassing(entry.name)) continue
    const path = join(from, entry.name)
    const stat = statOf(path)
    if (!stat?.isFile() || now - Number(stat.mtimeMs) < TIDY_FRESH_MS) continue
    found.push({ id: 0, name: entry.name, path, size: stat.size, changed: Number(stat.mtimeMs) })
  }
  found.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  files = found.slice(0, TIDY_FILES_MAX).map((file, index) => ({ ...file, id: index + 1 }))
  more = found.length - files.length
  items = []
}

/** What the window sees now. */
function state(problem?: TidyProblem): TidyState {
  const last = readJournal()
  return {
    from: from ? { name: basename(from), files: files.length, more } : null,
    to: to ? basename(to) : null,
    items,
    undo: last && { files: last.moves.length, at: last.at },
    ...(problem && { problem })
  }
}

/** Lets the person pick one of the two folders. */
async function pick(window: WebContents, which: unknown): Promise<TidyState> {
  if (reading || moving) return state('busy')
  const words = computerTexts().tidy
  const source = which !== 'to'
  const options = {
    title: source ? words.pickFrom : words.pickTo,
    message: source ? words.pickFrom : words.pickTo,
    properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[],
    defaultPath: (source ? from : to) || app.getPath(source ? 'downloads' : 'documents')
  }
  const parent = BrowserWindow.fromWebContents(window)
  const picked = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options)
  if (picked.canceled || !picked.filePaths[0]) return state()
  try {
    const real = realpathSync.native(picked.filePaths[0])
    if (tooWide(real)) return state('wide')
    if (source) {
      from = real
      // Until another one is picked, the folders are made in the same place.
      to = real
      list()
    } else {
      to = real
      // The proposals were made with the folders of the other place.
      items = []
    }
    return state()
  } catch {
    return state('gone')
  }
}

/** The fingerprint of a file, read a piece at a time. */
const printOf = (path: string): Promise<string> =>
  new Promise((done, fail) => {
    const hash = createHash('sha256')
    createReadStream(path)
      .on('data', (piece) => hash.update(piece))
      .on('error', fail)
      .on('end', () => done(hash.digest('hex')))
  })

/**
 * The second copies of a file: same bytes, and a name like «conto (1).pdf» or «conto copia.pdf». ! Two names given by a
 * person, «contratto» and «copia firmata», may mean something: those are left alone. The shortest name stays.
 */
async function twins(): Promise<Set<number>> {
  const found = new Set<number>()
  const sizes = new Map<bigint, Listed[]>()
  for (const file of files) if (file.size > 0n) sizes.set(file.size, [...(sizes.get(file.size) ?? []), file])
  for (const same of sizes.values()) {
    if (same.length < 2) continue
    const prints = await Promise.all(same.map(({ path }) => printOf(path).catch(() => path)))
    const kept = new Set<string>()
    const order = same.map((file, index) => ({ file, print: prints[index] }))
    for (const { file, print } of order.sort((a, b) => a.file.name.length - b.file.name.length))
      if (kept.has(print)) {
        if (isCopyName(file.name)) found.add(file.id)
      } else kept.add(print)
  }
  return found
}

/** The names of the folders in the place the files go to. */
const foldersThere = (): string[] =>
  readdirSync(to, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !/\.app$/i.test(entry.name))
    .map(({ name }) => name)
    .sort((a, b) => a.localeCompare(b))

/** The beginning of the words of a file; empty when it has none that can be read. */
async function textOf({ name, path }: Listed): Promise<string> {
  if (SILENT.test(name)) return ''
  const text = await readOneFile(path, undefined, TIDY_PDF_PAGES)
  return text === 'error' ? '' : text.replace(/\s+/g, ' ').trim().slice(0, TIDY_TEXT_MAX)
}

/** Tells the window how many files are done. */
const tell = (window: WebContents, done: number) =>
  !window.isDestroyed() && window.send('tidy:part', done, files.length)

/**
 * Has the model read the files, some at a time. Installers and second copies are put aside by the program.
 *
 * @param window - who asks, and hears how far it is
 * @param signal - Stop
 * @returns why it did not get to the end, or undefined
 */
async function propose(window: WebContents, signal: AbortSignal): Promise<TidyProblem | undefined> {
  const settings = getSettings()
  const model = projectModel(settings, '')
  if (await externalDestination(model)) return 'online'
  const language = computerLanguage()
  const aside = TIDY_ASIDE[language]
  const second = await twins()
  const now = Date.now()
  const folders = folderChoices(foldersThere(), language)
  const found = new Map<number, TidyItem>()
  const papers: TidyPaper[] = []
  for (const file of files) {
    if (signal.aborted) return 'stopped'
    const { id, name: was } = file
    const group = second.has(id) ? 'twin' : isOldInstaller(was, file.changed, now) ? 'installer' : undefined
    if (group) found.set(id, { id, was, name: was, folder: aside, group })
    else {
      const text = await textOf(file)
      if (text.length < 20) found.set(id, { id, was, doubt: 'unknown' })
      else papers.push({ id, was, text })
    }
    // What is left to ask counts as not done yet.
    tell(window, found.size)
  }
  let problem: TidyProblem | undefined
  for (let at = 0; at < papers.length && !problem; at += TIDY_ASK_FILES) {
    const part = papers.slice(at, at + TIDY_ASK_FILES)
    const raw = await askOnce(
      settings,
      model,
      TIDY_SYSTEM,
      tidyQuestion(part, folders),
      AbortSignal.any([signal, AbortSignal.timeout(TIDY_TIMEOUT_MS)]),
      tidySchema(folders)
    ).catch(() => '')
    if (signal.aborted) problem = 'stopped'
    // Nothing at all is a model that is off.
    else if (!raw.trim()) problem = 'model'
    else for (const item of tidyAnswer(raw, part, folders) ?? []) found.set(item.id, item)
    tell(window, found.size)
  }
  items = files.map(({ id, name }) => found.get(id) ?? { id, was: name, doubt: 'unknown' })
  return problem
}

/** Reads the folder again, and then the files. */
async function read(window: WebContents): Promise<TidyState> {
  if (reading || moving || replyInProgress()) return state('busy')
  if (!from) return state('gone')
  const mine = (reading = new AbortController())
  try {
    list()
    return state(await propose(window, mine.signal))
  } catch {
    return state('gone')
  } finally {
    reading = null
  }
}

/** Whether a file is still as it was when it was read. ! Otherwise what was said of it may not be true any more. */
function sameAsListed(id: number): Listed | null {
  const file = files.find((one) => one.id === id)
  const stat = file && statOf(file.path)
  return file && stat?.isFile() && stat.size === file.size && Number(stat.mtimeMs) === file.changed ? file : null
}

/** The place of one file, checked now. @returns the move and the folder to make for it, or null when it cannot be */
function placeOf(item: TidyItem, taken: Set<string>): { move: PlannedMove; folder: string } | null {
  const file = sameAsListed(item.id)
  if (!file || !item.name || !item.folder) return null
  const root = item.group ? from : to
  // ! Links resolved: a folder that leads out of the one picked is refused.
  const inside = insideRepo(root, join(item.folder, item.name), true)
  if (!inside || dirname(dirname(inside.full)) !== root || inside.full === file.path) return null
  const path = freeFile(inside.full, (one) => taken.has(one.toLowerCase()))
  const move = planMove(file.path, path)
  if (!move) return null
  taken.add(path.toLowerCase())
  return { move, folder: dirname(path) }
}

/**
 * Moves the files with a tick.
 *
 * @param ids - which ones, not trusted
 * @returns how many moved, and how many stayed because something had changed
 */
async function move(ids: unknown): Promise<TidyState & { result?: TidyMoved }> {
  if (reading || moving) return state('busy')
  const asked = new Set(Array.isArray(ids) ? ids : [])
  const chosen = items.filter(({ id, name }) => name && asked.has(id))
  if (!chosen.length) return state()
  moving = true
  try {
    const taken = new Set<string>()
    const good = chosen.flatMap((item) => {
      const place = placeOf(item, taken)
      return place ? [{ item, ...place }] : []
    })
    const folders = [...new Set(good.map(({ folder }) => folder))].filter((folder) => !statOf(folder))
    const before = readJournal()
    // What an earlier tidying left halfway stays in the journal: undoing this one puts that right too.
    const pending = pendingMoves(before)
    // ! Before anything moves: without its journal a tidying could not be taken back.
    try {
      if (good.length) writeJournal({ at: Date.now(), folders, moves: [...pending, ...good.map((one) => one.move)] })
    } catch {
      return state('journal')
    }
    const done = new Set<number>()
    let twice = 0
    for (const { item, move: planned, folder } of good)
      try {
        if (!statOf(folder)) mkdirSync(folder)
        // ! Looked at again now: moving the others may have taken minutes, and a folder can become a link meanwhile.
        if (realpathSync.native(folder) !== folder || !sameAsListed(item.id)) continue
        await moveOne(planned)
        done.add(item.id)
      } catch (error) {
        // It stayed where it was, and the count says so.
        if (error instanceof TwiceError) twice += 1
      }
    // Nothing moved: the tidying to take back is still the one before.
    if (!done.size && !twice) {
      if (before) writeJournal(before)
      else await forgetJournal()
    }
    items = items.filter(({ id }) => !done.has(id))
    files = files.filter(({ id }) => !done.has(id))
    return {
      ...state(),
      result: { moved: done.size, kept: chosen.length - done.size - twice, ...(twice && { twice }) }
    }
  } finally {
    moving = false
  }
}

/** Puts the last tidying back, also after a restart. */
async function undo(): Promise<TidyState & { result?: TidyUndone }> {
  if (reading || moving) return state('busy')
  const last = readJournal()
  if (!last) return state()
  moving = true
  try {
    const result = await undoMoves(last)
    if (from) list()
    return { ...state(), result }
  } catch {
    return state('gone')
  } finally {
    moving = false
  }
}

ipcMain.handle('tidy:state', () => state())
ipcMain.handle('tidy:pick', (event, which: unknown) => pick(event.sender, which))
ipcMain.handle('tidy:read', (event) => read(event.sender))
ipcMain.on('tidy:stop', () => reading?.abort())
ipcMain.handle('tidy:move', (_event, ids: unknown) => move(ids))
ipcMain.handle('tidy:undo', () => undo())
