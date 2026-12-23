import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { purgedTrash } from '../../shared/trash'
import { keepRecordingLinks } from '../../shared/meetings'
import { compactPages, retainChats, compareChats, markExpiring, isPastRetention } from '../../shared/retention'
import { asBackup, readBackup } from '../../shared/backup'
import { writeNotebooks } from '../notebookFiles'
import { notebookNote, baseNotebook } from '../../shared/notebooks'
import type { BackupFile } from '../../shared/types'
import { clampSettings } from './settings'
import { data } from './state'
import { copiesFolder, dayStamp, persist } from './disk'
import { currentKey, fileText, isLocked } from './dataKey'
import { isSealed, unseal } from './sealing'
import type { SealedFile } from '../../shared/encryption'
import { dropTemporary, sortedConversations } from './conversations'
import { pinRecordings } from './recordings'
import { computerTexts } from '../language'

/**
 * Tidies the chats in memory: shortens saved web pages, moves orphan chats to the base
 * project, keeps at most two pinned and drops the expired ones. Does not write to disk.
 *
 * @returns true if something changed and needs saving
 */
export function tidyArchive(): boolean {
  let changed = false
  for (const conversation of data.conversations) {
    if (compactPages(conversation.transcript)) changed = true
  }
  for (const conversation of data.conversations) {
    const id = conversation.quadernoId
    if (!id || !data.settings.quaderni.some((notebook) => notebook.id === id)) {
      conversation.quadernoId = baseNotebook(data.settings.quaderni).id
      changed = true
    }
  }
  const pinned = data.conversations.filter((conversation) => conversation.fissata).sort(compareChats)
  for (const extra of pinned.slice(2)) {
    extra.fissata = false
    delete extra.pinOrder
    changed = true
  }
  const before = data.conversations.length
  const activeBefore = data.activeId
  // ! Before dropping the expired ones: a chat never warned about starts its warning now.
  if (markExpiring(data.conversations, data.settings.retentionDays)) changed = true
  const retained = retainChats(data.conversations, data.activeId, data.settings.retentionDays)
  data.conversations = retained.conversations
  data.activeId = retained.activeId
  if (data.conversations.length !== before || data.activeId !== activeBefore) changed = true
  // The bin lets go of what is a week old.
  if (data.trash?.length) {
    const kept = purgedTrash(data.trash, Date.now())
    if (kept.length !== data.trash.length) {
      data.trash = kept
      changed = true
    }
  }
  return changed
}

/**
 * Everything a backup file holds: projects and chats, without the settings.
 *
 * @returns the content of «Scarica una copia»
 */
export function exportArchive(): BackupFile {
  const file: BackupFile = {
    lume: 1,
    esportato: Date.now(),
    quaderni: data.settings.quaderni,
    quadernoId: data.settings.quadernoId,
    tagNames: data.settings.tagNames,
    conversations: data.conversations.filter((chat) => !chat.temporary),
    // Always, even empty: restoring a copy made with no lists then empties them, as the copy was.
    lists: data.lists ?? [],
    kept: data.kept ?? []
  }
  // ! Where the files were stays on this computer: a copy goes around, and restoring it drops the paths anyway.
  return JSON.parse(JSON.stringify(file, (key, value) => (key === 'originalPath' ? undefined : value))) as BackupFile
}

/**
 * The copy of the chats to hand out («Scarica una copia», the weekly copy): encrypted when encryption is on,
 * so it opens again only with the phrase.
 *
 * @returns the archive, or its encrypted form
 */
export function exportArchiveForCopy(): BackupFile | SealedFile {
  return JSON.parse(fileText(exportArchive())) as BackupFile | SealedFile
}

/**
 * A copy to restore, opened if it is encrypted.
 *
 * @param raw - the parsed file, not yet trusted
 * @returns its content, or why it cannot be opened here
 */
function openCopy(raw: unknown): { ok: true; value: unknown } | { ok: false; errore: string } {
  if (!isSealed(raw)) return { ok: true, value: raw }
  const texts = computerTexts().encryption.errors
  const opened = unseal(raw, currentKey())
  if (!opened.ok) {
    const reason = { nokey: texts.backupNoKey, otherkey: texts.backupOtherKey, broken: texts.backupBroken }[opened.why]
    return { ok: false, errore: reason }
  }
  try {
    return { ok: true, value: JSON.parse(opened.text) }
  } catch {
    return { ok: false, errore: texts.backupBroken }
  }
}

/**
 * Opens a copy the way a restore would, without putting anything back.
 *
 * @param raw - the parsed file, not yet trusted
 * @returns how many chats a restore would find, or null when it would not open
 */
export function chatsInCopy(raw: unknown): number | null {
  const opened = openCopy(raw)
  if (!opened.ok) return null
  const backup = readBackup(asBackup(opened.value), computerTexts().errors)
  return backup.ok ? backup.file.conversations.length : null
}

/** Names of the safety copies made before a restore, and how many of them are kept. */
const BEFORE_RESTORE = /^prima-di-rimettere-[\d-]+\.json$/
const BEFORE_RESTORE_KEPT = 3

/**
 * Saves the current chats before a restore replaces them: the daily copy dates from this
 * morning, so anything done since would be lost. Written in the «Scarica una copia» format,
 * so it can be restored from Fioca.
 *
 * @throws if the file cannot be written
 */
function copyBeforeRestore(): void {
  const folder = copiesFolder()
  mkdirSync(folder, { recursive: true })
  const now = new Date()
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')
  const name = `prima-di-rimettere-${dayStamp(now)}-${time}-${String(now.getMilliseconds()).padStart(3, '0')}.json`
  writeFileSync(join(folder, name), fileText(exportArchive()), 'utf8')
  const oldCopies = readdirSync(folder)
    .filter((file) => BEFORE_RESTORE.test(file))
    .sort()
  for (const oldCopy of oldCopies.slice(0, -BEFORE_RESTORE_KEPT)) unlinkSync(join(folder, oldCopy))
}

/**
 * Replaces chats and projects with those of a backup file, after saving the current ones.
 *
 * @param raw - the parsed file, not yet trusted
 * @returns how many chats were rejected as invalid and how many had already expired,
 *   or why nothing was touched
 */
export function importArchive(
  raw: unknown
): { ok: true; scartate: number; scadute: number } | { ok: false; errore: string } {
  // ! Locked chats: nothing is written to disk, so an import would be lost without a word.
  if (isLocked()) return { ok: false, errore: computerTexts().encryption.lockedNote }
  const opened = openCopy(raw)
  if (!opened.ok) return opened
  const backup = readBackup(asBackup(opened.value), computerTexts().errors)
  if (!backup.ok) return backup
  try {
    copyBeforeRestore()
  } catch (error) {
    console.error('Copia prima di rimettere non riuscita:', error instanceof Error ? error.message : error)
    return { ok: false, errore: computerTexts().errors.cannotSaveFirst }
  }
  data.settings = clampSettings({
    ...data.settings,
    quaderni: backup.file.quaderni,
    quadernoId: backup.file.quadernoId,
    // An older copy has none: the names of now stay.
    ...(backup.file.tagNames && { tagNames: backup.file.tagNames }),
    nota: notebookNote(
      { quaderni: backup.file.quaderni, quadernoId: backup.file.quadernoId, nota: '' },
      backup.file.quadernoId
    )
  })
  // A temporary chat open now does not survive the replacement, and late work must not bring it back.
  dropTemporary(null)
  pinRecordings()
  keepRecordingLinks(
    [...data.conversations, ...(data.trash ?? []).map((entry) => entry.chat)],
    backup.file.conversations
  )
  data.conversations = backup.file.conversations
  // A copy older than the lists has none: the lists of now stay.
  if (backup.file.lists) data.lists = backup.file.lists
  if (backup.file.kept) data.kept = backup.file.kept
  data.activeId = sortedConversations()[0]?.id ?? null
  // Chats older than the retention period do not come back: the user has to be told.
  const countNonEmpty = () => data.conversations.filter((conversation) => conversation.messages.length > 0).length
  const before = countNonEmpty()
  // No warning first for these: they are not in Fioca yet, and the screen says how many stay out.
  data.conversations = data.conversations.filter((chat) => !isPastRetention(chat, data.settings.retentionDays))
  data.activeId = sortedConversations()[0]?.id ?? null
  tidyArchive()
  const expired = before - countNonEmpty()
  try {
    writeNotebooks(data.settings.quaderni)
  } catch {
    /* the backup is already in the state: the files realign at the next start */
  }
  persist()
  return { ok: true, scartate: backup.scartate, scadute: expired }
}
