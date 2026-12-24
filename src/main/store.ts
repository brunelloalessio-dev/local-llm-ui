// The public door of the storage: the rest of the app and the tests import from here.

import { app } from 'electron'
import { existsSync, renameSync } from 'fs'
import { join } from 'path'
import { isTestCopy } from './paths'
import type { PersistedState, Settings } from '../shared/types'
import { defaultSettings, freshData } from './storage/settings'
import { data, setData } from './storage/state'
import {
  filePath,
  dailyCopies,
  copyOfTheDay,
  lastGoodCopy,
  persist,
  readData,
  readDataFile,
  secretsNeedNewLock
} from './storage/disk'
import { loadKey, setLocked } from './storage/dataKey'
import { finishEncryptionMove } from './storage/encryptionSwitch'
import { tidyAutomations } from './storage/automations'
import { syncNotebooks } from './storage/preferences'
import { tidyArchive } from './storage/archive'
import { markExpiring } from '../shared/retention'

export {
  deleteAutomation,
  getAutomations,
  saveAutomation,
  recordEventDone,
  recordOutcome,
  recordUnseen,
  recordWaiting,
  recordFolderSeen,
  recordRun,
  recordSignature,
  recordNotes
} from './storage/automations'
export { deletePrompt, getPrompts, recordProcedureNotes, savePrompt } from './storage/prompts'
export { chatsInCopy, exportArchive, exportArchiveForCopy, importArchive } from './storage/archive'
export {
  createConversation,
  decideMemory,
  rateReply,
  bookmarkMessage,
  keepVersion,
  deleteConversation,
  mergeConversations,
  forkConversation,
  pinConversation,
  tagConversation,
  getConversation,
  renameConversation,
  rewindLastTurn,
  restoreConversation,
  eraseFromTrash,
  eraseConversation,
  emptyTrash,
  saveConversation,
  setActive,
  sortedConversations
} from './storage/conversations'
export { syncNotebooks, notebookFile, updateSettings } from './storage/preferences'
export { defaultSettings } from './storage/settings'

/**
 * Loads chats and settings from disk into memory, once at startup.
 * With no data file it imports the old app's data or starts fresh; with a broken one it
 * sets it aside and falls back to the last good backup.
 *
 * @returns the state now in use
 */
export function loadStore(): PersistedState {
  const target = filePath()
  loadKey()
  setLocked(false)
  if (!existsSync(target)) {
    const legacy = join(app.getPath('appData'), 'Grok Locale', 'dati.json')
    const hasLegacy = !isTestCopy() && existsSync(legacy)
    const imported = hasLegacy ? readData(legacy) : null
    // With the old app or some backups next to it, Fioca was already here even without dati.json.
    const fromScratch = !hasLegacy && dailyCopies().length === 0
    setData(
      imported ?? (fromScratch ? freshData() : { settings: defaultSettings(), conversations: [], activeId: null })
    )
    syncNotebooks()
    tidyArchive()
    tidyAutomations()
    persist()
    return data
  }
  const read = readDataFile(target)
  if ('why' in read && read.why !== 'broken') {
    // ! Encrypted chats without their key here: nothing is touched or written until the phrase opens them.
    setLocked(true)
    setData({ settings: defaultSettings(), conversations: [], activeId: null })
    return data
  }
  const loaded = 'state' in read ? read.state : null
  if (loaded) {
    finishEncryptionMove()
    copyOfTheDay()
    setData(loaded)
    const notesChanged = syncNotebooks()
    const automationsChanged = tidyAutomations()
    // ! Clean up before deciding whether to save: inside the `||` a changed note would skip it.
    const archiveChanged = tidyArchive()
    if (notesChanged || archiveChanged || automationsChanged) persist()
  } else {
    const broken = target.replace(/\.json$/, `.corrotto-${Date.now()}.json`)
    try {
      renameSync(target, broken)
    } catch {
      /* if it cannot be renamed, a clean state overwrites it anyway */
    }
    const copy = lastGoodCopy()
    setData(copy?.state ?? { settings: defaultSettings(), conversations: [], activeId: null })
    // * Said above the chat until dismissed: the last part may be missing, or everything.
    data.settings.restoredFrom = copy?.day ?? 'none'
    syncNotebooks()
    tidyAutomations()
    persist()
  }
  return data
}

/**
 * Starts the warning of the chats that have come close to expiring while Fioca is open.
 *
 * @returns true if something changed, so the screens must read the chats again
 */
export function noteExpiringChats(): boolean {
  const changed = markExpiring(data.conversations, data.settings.retentionDays)
  if (changed || secretsNeedNewLock()) persist()
  return changed
}

/**
 * The whole state held in memory.
 *
 * @returns the live object, not a copy
 */
export function getState(): PersistedState {
  return data
}

/**
 * Whether to ask the first-run questions: only on data created just now, and only while
 * there is nothing to lose.
 *
 * @returns true while the questions are still unanswered
 */
export function isFirstRun(): boolean {
  // A chat written meanwhile from the phone: the starting choices stay, and we stop asking.
  if (data.daScegliere && data.conversations.some((chat) => chat.messages.length > 0)) markChosen()
  return data.daScegliere === true
}

/** Records that the first-run questions are answered. */
export function markChosen(): void {
  if (!data.daScegliere) return
  delete data.daScegliere
  persist()
}

/**
 * The current settings.
 *
 * @returns the live settings object
 */
export function getSettings(): Settings {
  return data.settings
}
