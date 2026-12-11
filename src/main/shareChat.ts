import { app, BrowserWindow, ShareMenu } from 'electron'
import { mkdirSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { ExportResult } from '../shared/types'
// Loaded here because both are Mac-only helpers for the window: they register the calls of the Services entry and of the text reader.
import './macService'
import './tailscale'
import './visionText'
import { chatPdfBytes, sharedPdfName } from './exportPdf'

/**
 * Opens the Mac's share menu (AirDrop, Messages, Mail…) with the chat as a PDF. Only the window, and only on the Mac.
 * The file is written in a temporary folder that is emptied each time: nothing stays after the next share.
 *
 * @param parent the window the menu belongs to
 * @param defaultName the chat's title
 * @param content the chat as Markdown
 * @returns ok once the menu is open, or a failure when the PDF could not be made
 */
export async function shareChat(
  parent: BrowserWindow | null,
  defaultName: unknown,
  content: unknown
): Promise<ExportResult> {
  if (process.platform !== 'darwin') return { ok: false }
  try {
    const dir = join(app.getPath('temp'), 'fioca-condividi')
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    const file = join(dir, sharedPdfName(defaultName))
    writeFileSync(file, await chatPdfBytes(content))
    new ShareMenu({ filePaths: [file] }).popup(parent ? { window: parent } : undefined)
    return { ok: true, path: file }
  } catch {
    return { ok: false }
  }
}
