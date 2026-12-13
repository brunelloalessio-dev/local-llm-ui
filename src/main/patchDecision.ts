import { ipcMain, app } from 'electron'
import { randomUUID } from 'node:crypto'
import { readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { CHANGE_BACKUP_DAYS } from '../shared/limits'
import type { PatchOnMessage } from '../shared/patch'
import { writeChanges, restoreChanges } from './fileChange'
import { filesWriteOn } from './reply/patchCall'
import { computerTexts } from './language'
import { snapshot } from './service/common'
import { getConversation, getSettings, saveConversation } from './store'

/** How long the old texts are kept for «Undo», in milliseconds. */
const BACKUP_KEEP_MS = CHANGE_BACKUP_DAYS * 86_400_000

/** Whether a card is being written right now, by message: a second click waits for the first. */
const writing = new Set<string>()

/** @returns the folder where the old texts of applied changes are kept */
const backupsFolder = () => join(app.getPath('userData'), 'patch-backups')

/**
 * Removes the backups older than `BACKUP_KEEP_MS`.
 *
 * @param folder - the folder of all the backups
 */
async function pruneBackups(folder: string): Promise<void> {
  try {
    for (const name of await readdir(folder)) {
      const path = join(folder, name)
      if (Date.now() - (await stat(path)).mtimeMs > BACKUP_KEEP_MS) await rm(path, { recursive: true, force: true })
    }
  } catch {
    // No folder yet: nothing to remove.
  }
}

/**
 * Applies the answer to the card of proposed changes: writes the files, puts the old text back, or drops the card.
 *
 * ! This is the only place that writes the files the model proposed changes to, and only on a
 * click on the card in the computer's window. The model's call never gets here: it only draws the
 * card. It is not in `operations.ts`, so no other device can ask this computer to write.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param choice - `applica` writes, `annulla` restores what `applica` wrote, `no` drops the card
 * @returns whether it went well, and why not
 */
export async function decidePatch(
  conversationId: string,
  messageId: string,
  choice: 'applica' | 'annulla' | 'no'
): Promise<{ ok: boolean; errore?: string }> {
  const words = computerTexts().patch
  const card = getConversation(conversationId)?.messages.find((item) => item.id === messageId)?.patch
  if (!card) return { ok: false, errore: words.gone }
  const expected = choice === 'annulla' ? 'applied' : 'proposed'
  // Answered already, maybe from another screen: nothing to write twice.
  if (card.state !== expected) return { ok: true }
  if (writing.has(messageId)) return { ok: true }
  writing.add(messageId)
  try {
    if (choice === 'applica') {
      if (!filesWriteOn(getSettings())) return { ok: false, errore: words.off }
      await pruneBackups(backupsFolder())
      const backup = randomUUID()
      const result = await writeChanges(card.files, join(backupsFolder(), backup))
      if ('errore' in result) return { ok: false, errore: result.errore }
      mark(conversationId, messageId, { state: 'applied', files: result.files, backup })
    } else if (choice === 'annulla') {
      if (!card.backup) return { ok: false, errore: words.noBackup }
      const result = await restoreChanges(card.files, join(backupsFolder(), card.backup))
      if (result.errore) return { ok: false, errore: result.errore }
      mark(conversationId, messageId, { state: 'undone', told: false })
    } else mark(conversationId, messageId, { state: 'dropped' })
    return { ok: true }
  } catch (error) {
    const gone = (error as NodeJS.ErrnoException)?.code === 'ENOENT'
    return { ok: false, errore: gone ? words.noBackup : error instanceof Error ? error.message : words.failed }
  } finally {
    writing.delete(messageId)
  }
}

/**
 * Changes the card of a message, reading the chat again first: it may have changed while the files were written.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param change - what to put on the card
 */
function mark(conversationId: string, messageId: string, change: Partial<PatchOnMessage>): void {
  const fresh = getConversation(conversationId)
  const target = fresh?.messages.find((item) => item.id === messageId)
  if (!fresh || !target?.patch) return
  target.patch = { ...target.patch, ...change }
  saveConversation(fresh)
}

// Only the window asks: the files of a card are written here, so another device must not be able to ask.
ipcMain.handle('patch:decide', async (_event, conversationId: unknown, messageId: unknown, choice: unknown) => {
  const valid =
    typeof conversationId === 'string' &&
    typeof messageId === 'string' &&
    (choice === 'applica' || choice === 'annulla' || choice === 'no')
  const result = valid
    ? await decidePatch(conversationId, messageId, choice)
    : { ok: false, errore: computerTexts().patch.gone }
  return { ...result, state: snapshot({ remoto: false }) }
})
