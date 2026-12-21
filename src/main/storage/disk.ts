import { repairChats } from '../../shared/chatRepair'
import { app } from 'electron'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { join } from 'path'
import { normalizeAutomations } from '../../shared/automations'
import { normalizePrompts } from '../../shared/prompts'
import { readKept } from '../../shared/kept'
import { readTickLists } from '../../shared/tickList'
import type { PersistedState, Settings } from '../../shared/types'
import type { TrashedChat } from '../../shared/trash'
import { clampSettings } from './settings'
import { data } from './state'
import { currentKey, fileText, isLocked } from './dataKey'
import { canSeal, isOldSeal, openSecret, sealSecret } from './keychain'
import { openJson, type OpenFailure } from './sealing'

/**
 * The data file.
 *
 * @returns the full path of dati.json
 */
export function filePath(): string {
  return join(app.getPath('userData'), 'dati.json')
}

/** How many daily copies are kept, their file name, and the last one already taken. */
const COPIES_KEPT = 7
const COPY_NAME = /^dati-\d{4}-\d{2}-\d{2}\.json$/
let lastCopy = ''

/**
 * The backups folder.
 *
 * @returns its full path
 */
export function copiesFolder(): string {
  return join(app.getPath('userData'), 'backup')
}

/**
 * A date in local time, as used in file names.
 *
 * @param when - the moment, now by default
 * @returns `YYYY-MM-DD`
 */
export function dayStamp(when = new Date()): string {
  /** Two digits, zero padded. */
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}`
}

/**
 * The daily copies available.
 *
 * @returns their file names, oldest first; empty if the folder cannot be read
 */
export function dailyCopies(): string[] {
  try {
    return readdirSync(copiesFolder())
      .filter((name) => COPY_NAME.test(name))
      .sort()
  } catch {
    return []
  }
}

/**
 * One copy of dati.json a day, as it was before today's changes. The last seven are kept.
 * A failure is only logged: it must not stop the save.
 */
export function copyOfTheDay(): void {
  const today = `${filePath()}:${dayStamp()}`
  if (lastCopy === today) return
  try {
    if (!existsSync(filePath())) return
    const destination = join(copiesFolder(), `dati-${dayStamp()}.json`)
    if (!existsSync(destination)) {
      mkdirSync(copiesFolder(), { recursive: true })
      copyFileSync(filePath(), destination)
      for (const oldCopy of dailyCopies().slice(0, -COPIES_KEPT)) unlinkSync(join(copiesFolder(), oldCopy))
    }
    lastCopy = today
  } catch (error) {
    console.error('Copia del giorno non riuscita:', error instanceof Error ? error.message : error)
  }
}

/**
 * The most recent readable copy, for when dati.json is damaged.
 *
 * @returns its content and its day (`YYYY-MM-DD`), or null if no copy can be read
 */
export function lastGoodCopy(): { state: PersistedState; day: string } | null {
  for (const name of dailyCopies().reverse()) {
    const state = readData(join(copiesFolder(), name))
    if (state) return { state, day: name.slice('dati-'.length, -'.json'.length) }
  }
  return null
}

/** The secrets kept out of clear text, and the name of each encrypted copy on disk. */
const SECRETS = [
  ['apiKey', 'apiKeyCifrata'],
  ['extraHeaders', 'extraHeadersCifrata'],
  ['calendarUrl', 'calendarUrlCifrata'],
  ['telegramToken', 'telegramTokenCifrata']
] as const

/** A saved secret this installation cannot decrypt, kept as it is so a later save does not wipe it. */
const unreadable: Record<string, string> = {}

/** The last locked form of each secret, written back if it cannot be locked again. */
const lastSealed: Record<string, string> = {}

/**
 * Forgets the locked forms of some secrets, so an empty value is saved as empty.
 * ! Without it a key the Keychain did not open at this start would come back at the next one, next to whatever address
 * is there by then.
 *
 * @param fields - the settings to forget
 */
export function forgetLockedForms(fields: string[]): void {
  for (const [field, cipher] of SECRETS) {
    if (!fields.includes(field)) continue
    delete unreadable[cipher]
    delete lastSealed[cipher]
  }
}

/** Set when a secret was read with the lock of an older version. */
let oldLock = false

/** @returns whether a save is needed to lock the secrets again, so the Keychain stops asking */
export const secretsNeedNewLock = (): boolean => oldLock

/**
 * Decrypts one stored secret.
 *
 * @param encrypted - base64 of the encrypted value
 * @param cipher - the name it is stored under, used to keep it if it cannot be read
 * @returns the value, or empty if missing or unreadable
 */
function decrypt(encrypted: unknown, cipher: string): string {
  if (typeof encrypted !== 'string' || !encrypted) return ''
  try {
    const sealed = Buffer.from(encrypted, 'base64')
    const value = openSecret(sealed)
    lastSealed[cipher] = encrypted
    oldLock ||= isOldSeal(sealed)
    return value
  } catch {
    unreadable[cipher] = encrypted
    return ''
  }
}

/**
 * Locks a secret for the file.
 *
 * ! A Keychain that does not answer must not stop the save of the chats: the last locked form is
 * kept, and the secret is never written in clear.
 *
 * @param value - the secret
 * @param cipher - the name it is stored under
 * @returns base64, or undefined if it cannot be locked and never was
 */
function lockForDisk(value: string, cipher: string): string | undefined {
  try {
    lastSealed[cipher] = sealSecret(value).toString('base64')
  } catch (error) {
    console.error('A secret could not be locked:', error instanceof Error ? error.message : error)
  }
  return lastSealed[cipher]
}

/**
 * The state as written to disk.
 * ! The API key and the private calendar address are not left in clear text in dati.json:
 * ! the system keychain encrypts them, whenever encryption is available.
 *
 * @returns the object to serialise
 */
function forDisk(): unknown {
  const settings: Record<string, unknown> = { ...data.settings }
  let sealed = false
  for (const [field, cipher] of SECRETS) {
    const value = String(settings[field] || '')
    if (value) {
      delete unreadable[cipher]
      if (!canSeal()) continue
      settings[field] = ''
      const locked = lockForDisk(value, cipher)
      if (locked) settings[cipher] = locked
      else delete settings[cipher]
      sealed = true
    } else if (unreadable[cipher]) {
      settings[cipher] = unreadable[cipher]
      sealed = true
    }
  }
  // ! A temporary chat is never written: not here, not in the daily copies, which are copies of this file.
  const kept = data.conversations.filter((chat) => !chat.temporary)
  const activeId = kept.some((chat) => chat.id === data.activeId) ? data.activeId : (kept[0]?.id ?? null)
  return { ...data, settings: sealed ? settings : data.settings, conversations: kept, activeId }
}

/** Writes the state to disk through a temporary file, so a crash cannot leave it half written. */
export function persist(): void {
  // ! Chats waiting for their phrase are never overwritten by the empty state in memory.
  if (isLocked()) return
  copyOfTheDay()
  const dir = app.getPath('userData')
  mkdirSync(dir, { recursive: true })
  const target = filePath()
  const tmp = target + '.tmp'
  writeFileSync(tmp, fileText(forDisk(), true), 'utf8')
  replaceFile(tmp, target)
}

/**
 * The state as it would be written now, in clear: the encryption switch compares it with what it reads back.
 *
 * @returns the JSON text of dati.json before encryption
 */
export function clearDiskText(): string {
  return JSON.stringify(forDisk(), null, 2)
}

/**
 * Renames a file over another. On Windows an antivirus may hold the file open for a moment,
 * so it retries.
 *
 * @param from - the temporary file
 * @param to - the destination
 * @throws if it still fails
 */
export function replaceFile(from: string, to: string): void {
  for (let attempt = 1; ; attempt += 1) {
    try {
      renameSync(from, to)
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code || ''
      if (process.platform !== 'win32' || attempt >= 6 || !['EPERM', 'EACCES', 'EBUSY'].includes(code)) throw error
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * attempt)
    }
  }
}

/** Whether a stored bin entry has the shape of one: a moment and a chat with its messages. */
function isTrashed(entry: unknown): entry is TrashedChat {
  const chat = (entry as TrashedChat | null)?.chat
  return (
    typeof (entry as TrashedChat | null)?.at === 'number' &&
    typeof chat?.id === 'string' &&
    Array.isArray(chat.messages) &&
    Array.isArray(chat.transcript)
  )
}

/**
 * Reads a data file, correcting out-of-range settings.
 *
 * @param path - dati.json or one of its copies
 * @returns the state, or null if it cannot be read or parsed
 */
export function readData(path: string): PersistedState | null {
  const read = readDataFile(path)
  return 'state' in read ? read.state : null
}

/**
 * Reads a data file, clear or encrypted, and says why it failed.
 *
 * @param path - dati.json or one of its copies
 * @returns the state, or why not: `nokey` and `otherkey` for an encrypted file this computer cannot open,
 *   `broken` for anything else (missing, damaged, not JSON)
 */
export function readDataFile(path: string): { state: PersistedState } | { why: OpenFailure } {
  let opened: ReturnType<typeof openJson>
  try {
    opened = openJson(readFileSync(path, 'utf8'), currentKey())
  } catch {
    return { why: 'broken' }
  }
  if (!opened.ok) return { why: opened.why }
  const state = stateFrom(opened.value)
  return state ? { state } : { why: 'broken' }
}

/**
 * The state of a parsed data file.
 *
 * @param value - the parsed JSON
 * @returns the state, or null if it does not have the shape of one
 */
function stateFrom(value: unknown): PersistedState | null {
  try {
    const parsed = value as Partial<PersistedState>
    const repairedChats = repairChats(parsed.conversations).filter((chat) => !chat.temporary)
    const stored = parsed.settings as
      | (Settings & {
          apiKeyCifrata?: string
          extraHeadersCifrata?: string
          calendarUrlCifrata?: string
          telegramTokenCifrata?: string
        })
      | undefined
    return {
      settings: clampSettings({
        ...stored,
        apiKey: stored?.apiKey || decrypt(stored?.apiKeyCifrata, 'apiKeyCifrata'),
        extraHeaders: stored?.extraHeaders || decrypt(stored?.extraHeadersCifrata, 'extraHeadersCifrata'),
        calendarUrl: stored?.calendarUrl || decrypt(stored?.calendarUrlCifrata, 'calendarUrlCifrata'),
        telegramToken: stored?.telegramToken || decrypt(stored?.telegramTokenCifrata, 'telegramTokenCifrata')
      }),
      conversations: repairedChats,
      activeId: repairedChats.some((chat) => chat.id === parsed.activeId) ? (parsed.activeId ?? null) : null,
      // ! A missing field stays missing: it marks that the move from the digest is still to do.
      automazioni: parsed.automazioni === undefined ? undefined : normalizeAutomations(parsed.automazioni),
      digest: parsed.digest,
      ...(parsed.prompts === undefined ? {} : { prompts: normalizePrompts(parsed.prompts) }),
      ...(parsed.lists === undefined ? {} : { lists: readTickLists(parsed.lists) }),
      ...(parsed.kept === undefined ? {} : { kept: readKept(parsed.kept) }),
      ...(parsed.daScegliere === true ? { daScegliere: true } : {}),
      ...(Array.isArray(parsed.trash) ? { trash: parsed.trash.filter(isTrashed) } : {})
    }
  } catch {
    return null
  }
}
