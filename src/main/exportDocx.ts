import { BrowserWindow, dialog } from 'electron'
import { writeFileSync } from 'fs'
import { docxFromMarkdown } from '../shared/office/docxWrite'
import { writingDocx } from '../shared/office/writingDocx'
import { EXPORT_PDF_MAX } from '../shared/limits'
import type { ExportResult } from '../shared/types'
import { cutText, oneLine } from '../shared/validate'
import { computerTexts } from './language'

/**
 * Saves the chat as a Word file, from the window only. Nothing leaves the computer.
 *
 * @param parent the window the dialogs belong to
 * @param defaultName the suggested file name, usually the chat's title
 * @param content the chat as Markdown, or the text
 * @param writing true for a text written with Fioca, which has real titles and lists
 * @returns where it was written, or cancelled, or a failure
 */
export async function exportChatDocx(
  parent: BrowserWindow | null,
  defaultName: unknown,
  content: unknown,
  writing = false
): Promise<ExportResult> {
  const texts = computerTexts().computer.save
  const clean = oneLine(defaultName, 60)
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
  const options = {
    title: writing ? texts.writing : texts.chat,
    defaultPath: `${clean || texts.chatFile}.docx`,
    filters: [{ name: 'Word', extensions: ['docx'] }]
  }
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return { ok: false, canceled: true }
  const file = /\.docx$/i.test(result.filePath) ? result.filePath : `${result.filePath}.docx`
  try {
    const text = cutText(content, EXPORT_PDF_MAX)
    writeFileSync(file, writing ? writingDocx(text) : docxFromMarkdown(text))
    return { ok: true, path: file }
  } catch {
    return { ok: false }
  }
}
