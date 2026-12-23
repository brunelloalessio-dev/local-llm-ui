// One answer as a picture (PNG), to send in a chat: light paper, drawn by a hidden page like the PDF. Nothing goes online.
import { app, type BrowserWindow } from 'electron'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { answerImageHtml, chatPdfSource, imageScale, IMAGE_WIDTH } from '../shared/chatPdf'
import { EXPORT_IMAGE_MAX } from '../shared/limits'
import type { ExportResult } from '../shared/types'
import { isObject } from '../shared/validate'
import { cleanFileName, exportFailed, hiddenPage, pickFile } from './exportPdf'
import { computerTexts } from './language'

/**
 * Takes a picture of a page, as tall as the page is.
 * ! Through the protocol of the developer tools, attached to this hidden page only: `capturePage` stops at the edge of
 * the window, and the page runs no scripts that could say how tall it is.
 *
 * @param html the whole document
 * @returns the PNG
 * @throws when the page cannot be drawn
 */
async function pagePicture(html: string): Promise<Buffer> {
  const dir = mkdtempSync(join(app.getPath('temp'), 'fioca-png-'))
  const page = hiddenPage(IMAGE_WIDTH)
  try {
    writeFileSync(join(dir, 'page.html'), html, 'utf8')
    await page.loadFile(join(dir, 'page.html'))
    const tools = page.webContents.debugger
    tools.attach()
    // The same picture whatever the screen is: without this a Retina one doubles it.
    await tools.sendCommand('Emulation.setDeviceMetricsOverride', {
      width: IMAGE_WIDTH,
      // ! The page is never shorter than its view: with a taller one a short answer would end in empty paper.
      height: 1,
      deviceScaleFactor: 1,
      mobile: false
    })
    const sizes: unknown = await tools.sendCommand('Page.getLayoutMetrics')
    const content = isObject(sizes) && isObject(sizes.cssContentSize) ? Number(sizes.cssContentSize.height) : 0
    if (!(content > 0)) throw new Error('empty')
    const shot: unknown = await tools.sendCommand('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: IMAGE_WIDTH, height: content, scale: imageScale(content) }
    })
    const picture = Buffer.from(isObject(shot) ? String(shot.data ?? '') : '', 'base64')
    if (!picture.length) throw new Error('empty')
    return picture
  } finally {
    if (!page.isDestroyed()) page.destroy()
    rmSync(dir, { recursive: true, force: true })
  }
}

/**
 * Saves an answer as a picture, from the window only.
 *
 * @param parent the window the dialogs belong to
 * @param defaultName the suggested file name
 * @param content the answer as Markdown; a very long one stops with a line that says so
 * @returns where it was written, or cancelled, or a failure
 */
export async function exportAnswerImage(
  parent: BrowserWindow | null,
  defaultName: unknown,
  content: unknown
): Promise<ExportResult> {
  const texts = computerTexts().computer.save
  const file = await pickFile(parent, cleanFileName(defaultName, texts.chatFile, 'png'), texts.reply, 'png')
  if (!file) return { ok: false, canceled: true }
  try {
    const picture = await pagePicture(answerImageHtml(chatPdfSource(content, EXPORT_IMAGE_MAX, texts.imageCut)))
    writeFileSync(file, picture)
    return { ok: true, path: file }
  } catch {
    await exportFailed(parent, texts.imageFailed)
    return { ok: false }
  }
}
