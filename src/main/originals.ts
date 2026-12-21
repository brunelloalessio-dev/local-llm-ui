/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// The files the attachments came from, for the viewer. Window only.
// ! It asks by attachment, not by path, and only a PDF is handed back. The saved path comes from the window's own
// message: the network cannot set it (see `chatRequest`).
import { ipcMain, shell } from 'electron'
import { existsSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { attachmentsOf, photosOf } from '../shared/attachments'
import { FILE_MAX } from '../shared/limits'
import type { Conversation } from '../shared/types'
import { getConversation } from './store'

/**
 * The saved path of one attachment.
 *
 * @param conversationId - the chat
 * @param messageId - the message with the attachment
 * @param index - its place among the attachments
 * @param conversation - the chat as a reply is changing it, when it is not saved yet
 * @returns the path, only if the file is still there
 */
export function pathOf(
  conversationId: unknown,
  messageId: unknown,
  index: unknown,
  conversation: Conversation | null | undefined = getConversation(String(conversationId))
): string | null {
  const message = conversation?.messages.find((item) => item.id === messageId)
  const path = attachmentsOf(message)[Number(index)]?.originalPath
  return path && existsSync(path) ? path : null
}

/**
 * The bytes of an attached PDF, to draw its pages. No other kind of file is handed to the page.
 *
 * @returns null if the file is gone, is not a PDF or grew too big
 */
export async function readOriginal(
  conversationId: unknown,
  messageId: unknown,
  index: unknown,
  conversation?: Conversation
): Promise<Uint8Array | null> {
  const path = pathOf(conversationId, messageId, index, conversation)
  if (!path || extname(path).toLowerCase() !== '.pdf') return null
  try {
    return (await stat(path)).size > FILE_MAX ? null : await readFile(path)
  } catch {
    return null
  }
}

/**
 * The bytes of a photo sent in a chat. Photos live in the chat itself, already shrunk.
 *
 * @param conversationId - the chat
 * @param messageId - the message with the photo
 * @param index - its place among the photos of the message
 * @param conversation - the chat as a reply is changing it, when it is not saved yet
 * @returns null when it is not there
 */
export function readPhoto(
  conversationId: string,
  messageId: string,
  index: number,
  conversation: Conversation | null | undefined = getConversation(conversationId)
): Uint8Array | null {
  const photo = photosOf(conversation?.messages.find((item) => item.id === messageId))[index]
  const data = /^data:image\/(?:jpeg|png);base64,(.+)$/s.exec(photo ?? '')?.[1]
  return data ? new Uint8Array(Buffer.from(data, 'base64')) : null
}

/**
 * Shows an attached file in its folder. It is never opened: opening could run it.
 *
 * @returns false if the file is gone
 */
function showOriginal(conversationId: unknown, messageId: unknown, index: unknown): boolean {
  const path = pathOf(conversationId, messageId, index)
  if (path) shell.showItemInFolder(path)
  return Boolean(path)
}

/** Window only: nobody on the network can ask for a file of this computer. */
export function registerOriginals(): void {
  ipcMain.handle('original:read', (_event, chatId: unknown, messageId: unknown, index: unknown) =>
    readOriginal(chatId, messageId, index)
  )
  ipcMain.handle('original:show', (_event, chatId: unknown, messageId: unknown, index: unknown) =>
    showOriginal(chatId, messageId, index)
  )
}
