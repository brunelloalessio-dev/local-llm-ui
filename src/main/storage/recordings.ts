// The meeting recordings on disk: where they are, encrypted or not, and when they go.
import { app } from 'electron'
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { basename, join } from 'path'
import { attachmentsOf } from '../../shared/attachments'
import { MEETING_ORPHAN_AGE_MS } from '../../shared/limits'
import { orphanRecordings } from '../../shared/meetings'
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
  writeFileSync(`${path}.tmp`, bytes)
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

/**
 * Deletes the recordings that no chat names, the bin included: a chat gone for good takes its voices
 * with it.
 *
 * @param now - the current time
 */
export function sweepRecordings(now = Date.now()): void {
  try {
    // ! With the chats waiting for their phrase, or set aside as damaged, none seems to be named.
    if (isLocked() || readdirSync(app.getPath('userData')).some((name) => name.startsWith('dati.corrotto-'))) return
    const chats = [...data.conversations, ...(data.trash ?? []).map((entry) => entry.chat)]
    const named = new Set(
      chats
        .flatMap((chat) => chat.messages)
        .flatMap((message) => attachmentsOf(message))
        .flatMap((doc) => (doc.originalPath ? [basename(doc.originalPath)] : []))
    )
    const files = recordingPaths().map((path) => ({ name: basename(path), written: statSync(path).mtimeMs }))
    for (const name of orphanRecordings(files, named, now - MEETING_ORPHAN_AGE_MS))
      unlinkSync(join(recordingsFolder(), name))
  } catch (error) {
    console.error('Cleaning the recordings failed:', error instanceof Error ? error.message : error)
  }
}

/** Looks a moment after the app opens, then every hour. */
export function startRecordingSweep(): void {
  setTimeout(sweepRecordings, 60_000).unref()
  setInterval(sweepRecordings, SWEEP_EVERY_MS).unref()
}
