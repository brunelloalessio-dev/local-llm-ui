// «Import chats» from Settings › Data: brings the chats exported from ChatGPT or Claude into a project called
// «Importate», where they can be searched and read like any other. Everything is read on this computer.
// ! Only from the computer's window (IPC, not `operations.ts`): no other device may make Fioca read a file.
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { readFileSync, statSync } from 'fs'
import {
  importSourceOf,
  readExport,
  type ChatImportResult,
  type ImportedChat,
  type ImportSource
} from '../shared/chatImport'
import { CHAT_IMPORT_FILE_MAX, MAX_PROJECTS } from '../shared/limits'
import { baseNotebook, projectModel } from '../shared/notebooks'
import { openZip } from '../shared/office/zip'
import { isPastRetention } from '../shared/retention'
import type { Conversation } from '../shared/types'
import { publish } from './eventStream'
import { computerTexts } from './language'
import { writeNotebooks } from './notebookFiles'
import { isLocked } from './storage/dataKey'
import { persist } from './storage/disk'
import { clampSettings } from './storage/settings'
import { data } from './storage/state'

/** The id of the project the imported chats go into. ! Stored on disk: the name of the id does not change. */
const PROJECT_ID = 'importate'

/**
 * The parsed `conversations` files of an export: a zip (ChatGPT may split the history in several files) or
 * the JSON on its own.
 *
 * @param path - the file the person picked
 * @returns the parsed files; empty when there is nothing readable
 */
async function conversationFiles(path: string): Promise<unknown[]> {
  if (statSync(path).size > CHAT_IMPORT_FILE_MAX) throw new Error('too big')
  const bytes = new Uint8Array(readFileSync(path))
  if (!path.toLowerCase().endsWith('.zip')) return [JSON.parse(new TextDecoder().decode(bytes))]
  const zip = openZip(bytes)
  const names = zip.names.filter((name) => /(^|\/)conversations(-\d+)?\.json$/.test(name)).sort()
  const files: unknown[] = []
  for (const name of names) files.push(JSON.parse(await zip(name)))
  return files
}

/**
 * The project the chats go into, without making it: «Importate», or the base project when every place is taken.
 *
 * @returns the id
 */
function importTarget(): string {
  const exists = data.settings.quaderni.some((project) => project.id === PROJECT_ID)
  return exists || data.settings.quaderni.length <= MAX_PROJECTS ? PROJECT_ID : baseNotebook(data.settings.quaderni).id
}

/**
 * Makes sure the «Importate» project exists. With every place for projects taken the base project is used.
 *
 * @returns the id of the project the chats go into
 */
function importProject(): string {
  if (data.settings.quaderni.some((project) => project.id === PROJECT_ID)) return PROJECT_ID
  if (data.settings.quaderni.length > MAX_PROJECTS) return baseNotebook(data.settings.quaderni).id
  data.settings = clampSettings({
    ...data.settings,
    quaderni: [...data.settings.quaderni, { id: PROJECT_ID, nome: computerTexts().chatImport.project, nota: '' }]
  })
  try {
    writeNotebooks(data.settings.quaderni)
  } catch {
    /* the files realign at the next start */
  }
  return PROJECT_ID
}

/**
 * A Fioca chat from an imported one. The model only receives the messages, as it would after any restart.
 *
 * @param chat - the chat read from the export
 * @param source - the service it came from
 * @param project - the project it goes into
 * @returns the chat, ready to store
 */
function toConversation(chat: ImportedChat, source: ImportSource, project: string): Conversation {
  const id = `import-${source}-${chat.sourceId}`
  return {
    id,
    title: chat.title,
    mode: 'chat',
    model: projectModel(data.settings, project),
    webSearch: false,
    quadernoId: project,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    messages: chat.messages.map((message, index) => ({
      id: `${id}-${index}`,
      role: message.role,
      content: message.content,
      at: message.at
    })),
    transcript: chat.messages.map((message) => ({ role: message.role, content: message.content }))
  }
}

/**
 * Stores the chats of an export that are not there yet and not past the days chats are kept.
 *
 * @param chats - the chats read
 * @param source - the service they came from
 * @returns how many were added, were already there, or were too old
 */
function storeChats(
  chats: ImportedChat[],
  source: ImportSource
): Required<Pick<ChatImportResult, 'added' | 'already' | 'expired'>> {
  const known = new Set(
    [...data.conversations, ...(data.trash ?? []).map((entry) => entry.chat)].map((chat) => chat.id)
  )
  const fresh: Conversation[] = []
  let already = 0
  let expired = 0
  const project = importTarget()
  for (const chat of chats) {
    const conversation = toConversation(chat, source, project)
    if (known.has(conversation.id)) already += 1
    else if (isPastRetention(conversation, data.settings.retentionDays)) expired += 1
    else {
      known.add(conversation.id)
      fresh.push(conversation)
    }
  }
  if (fresh.length) {
    // The project is made only when something comes in, so an import of nothing leaves no empty folder.
    importProject()
    data.conversations.push(...fresh)
    persist()
  }
  return { added: fresh.length, already, expired }
}

ipcMain.handle('chat-import:run', async (event): Promise<ChatImportResult> => {
  const texts = computerTexts().chatImport
  if (isLocked()) return { ok: false, error: texts.locked }
  const win = BrowserWindow.fromWebContents(event.sender)
  const options = {
    title: texts.pick,
    properties: ['openFile'] as 'openFile'[],
    filters: [{ name: texts.filter, extensions: ['zip', 'json'] }],
    defaultPath: app.getPath('downloads')
  }
  const picked = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  if (picked.canceled || !picked.filePaths[0]) return { ok: false, canceled: true }
  try {
    const files = await conversationFiles(picked.filePaths[0])
    const found = readExport(files)
    if (!found || !files.some((file) => importSourceOf(file))) return { ok: false, error: texts.unknown }
    const stored = storeChats(found.chats, found.source)
    publish({ type: 'cambiato' })
    return { ok: true, source: found.source, ...stored, days: data.settings.retentionDays }
  } catch {
    return { ok: false, error: texts.unreadable }
  }
})
