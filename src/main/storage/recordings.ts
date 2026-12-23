// The meeting recordings on disk: where they are, encrypted or not, and when they go.
import { app } from 'electron'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  utimesSync,
  writeFileSync
} from 'fs'
import { basename, join } from 'path'
import { attachmentsOf } from '../../shared/attachments'
import { MEETING_ORPHAN_AGE_MS, VOICE_KEEP_DAYS } from '../../shared/limits'
import { keepsSound, sweepPlan, VOICE_FILE, type RecordingOwners } from '../../shared/meetings'
import type { Attachment } from '../../shared/types'
import { isObject } from '../../shared/validate'
import { isLocked } from './dataKey'
import { areSealedBytes, sealBytes, unsealBytes } from './sealing'
import { data } from './state'

/** How often recordings left without a chat are looked for. */
const SWEEP_EVERY_MS = 60 * 60 * 1000

/** @returns where the recordings are kept, next to the chats, made if missing */
export function recordingsFolder(): string {
  const path = join(app.getPath('userData'), 'meetings')
  mkdirSync(path, { recursive: true })
  return path
}

/** @returns the full path of every recording */
export function recordingPaths(): string[] {
  const folder = recordingsFolder()
  return readdirSync(folder)
    .filter((name) => name.endsWith('.wav'))
    .map((name) => join(folder, name))
}

/**
 * Writes a file through a temporary one: a crash never leaves half a recording.
 *
 * @param path - the recording
 * @param bytes - its new content
 */
function replace(path: string, bytes: Buffer): void {
  // ! The date stays: the days of a voice note are counted from it, and encrypting must not start them again.
  const before = existsSync(path) ? statSync(path) : null
  writeFileSync(`${path}.tmp`, bytes)
  if (before) utimesSync(`${path}.tmp`, before.atime, before.mtime)
  renameSync(`${path}.tmp`, path)
}

/**
 * Encrypts one recording, if it is still in clear.
 *
 * @param path - the recording
 * @param key - the data key
 */
export function sealRecording(path: string, key: Buffer): void {
  const bytes = readFileSync(path)
  if (!areSealedBytes(bytes)) replace(path, sealBytes(bytes, key))
}

/**
 * Puts one recording back in clear, if this key encrypted it.
 *
 * @param path - the recording
 * @param key - the data key
 * @throws if it is encrypted and this key does not open it
 */
export function openRecording(path: string, key: Buffer): void {
  const bytes = readFileSync(path)
  if (!areSealedBytes(bytes)) return
  const clear = unsealBytes(bytes, key)
  if (!clear) throw new Error(`Cannot open: ${path}`)
  replace(path, clear)
}

/** The note of whose each recording is, next to them. */
const ownersFile = (): string => join(recordingsFolder(), 'owners.json')

/**
 * Reads the notes.
 *
 * @returns them, empty the first time
 * @throws if the file is there and does not read: deciding without it could delete a recording
 */
function readOwners(): RecordingOwners {
  if (!existsSync(ownersFile())) return {}
  const saved: unknown = JSON.parse(readFileSync(ownersFile(), 'utf8'))
  if (!isObject(saved)) throw new Error('The notes of the recordings do not read')
  return Object.fromEntries(
    Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  )
}

/** @returns when the last damaged data file was set aside, or 0 */
function lastDamage(): number {
  return Math.max(
    0,
    ...readdirSync(app.getPath('userData')).map((name) => Number(/^dati\.corrotto-(\d+)\.json$/.exec(name)?.[1] ?? 0))
  )
}

/**
 * Deletes the recordings of the chats gone for good, the bin included, and notes whose the others are.
 *
 * @param now - the current time
 */
export function sweepRecordings(now = Date.now()): void {
  try {
    // ! With the chats waiting for their phrase, every chat seems gone.
    if (isLocked()) return
    const chats = [...data.conversations, ...(data.trash ?? []).map((entry) => entry.chat)]
    const named = new Map<string, string>()
    for (const chat of chats)
      for (const doc of chat.messages.flatMap((message) => attachmentsOf(message)))
        if (doc.originalPath) named.set(basename(doc.originalPath), chat.id)
    const damaged = lastDamage()
    // What was there before a damaged file was set aside may belong to the chats inside it.
    const files = recordingPaths()
      .map((path) => ({ name: basename(path), written: statSync(path).mtimeMs }))
      .filter(
        (file) =>
          file.written > damaged ||
          (file.name.startsWith(VOICE_FILE) && file.written < now - VOICE_KEEP_DAYS * 86_400_000)
      )
    const owners = readOwners()
    const plan = sweepPlan(files, {
      named,
      chats: new Set(chats.map((chat) => chat.id)),
      owners,
      before: now - MEETING_ORPHAN_AGE_MS,
      voiceBefore: now - VOICE_KEEP_DAYS * 86_400_000
    })
    for (const name of plan.remove) unlinkSync(join(recordingsFolder(), name))
    const rest = Object.fromEntries(
      Object.entries(owners).filter(([name]) => !files.some((file) => file.name === name))
    )
    replace(ownersFile(), Buffer.from(JSON.stringify({ ...rest, ...plan.owners })))
  } catch (error) {
    console.error('Cleaning the recordings failed:', error instanceof Error ? error.message : error)
  }
}

/**
 * Marks every recording here as never to be deleted. Called before a copy replaces the chats: the ones
 * it leaves out may come back with the copy made just before.
 */
export function pinRecordings(): void {
  try {
    const all = recordingPaths().map((path) => [basename(path), ''])
    replace(ownersFile(), Buffer.from(JSON.stringify(Object.fromEntries(all))))
  } catch (error) {
    console.error('Marking the recordings failed:', error instanceof Error ? error.message : error)
  }
}

/** Looks a moment after the app opens, then every hour. */
export function startRecordingSweep(): void {
  setTimeout(sweepRecordings, 60_000).unref()
  setInterval(sweepRecordings, SWEEP_EVERY_MS).unref()
}

/** Where the recordings of the turns taken back were, by chat and file name, while Fioca stays open. */
const takenBack = new Map<string, string>()

/**
 * Remembers where the recordings of a message being taken back are. A phone gets the message
 * without the paths, so sending it again would lose the button to listen to them.
 *
 * @param chatId - the chat
 * @param documents - the attachments of the message taken back
 */
export function noteTakenBack(chatId: string, documents: Attachment[]): void {
  for (const doc of documents)
    if (doc.originalPath && keepsSound(doc.nome)) takenBack.set(`${chatId}/${doc.nome}`, doc.originalPath)
}

/**
 * Gives a message sent again the recordings it had.
 * ! The path is the one this computer remembered, never one from the request.
 *
 * @param chatId - the chat
 * @param documents - the attachments of the new message
 * @returns them, with the path put back where one was remembered
 */
export function withTakenBack(chatId: string, documents: Attachment[]): Attachment[] {
  return documents.map((doc) => {
    const path = takenBack.get(`${chatId}/${doc.nome}`)
    return path && !doc.originalPath ? { ...doc, originalPath: path } : doc
  })
}
