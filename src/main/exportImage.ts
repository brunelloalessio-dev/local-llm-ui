// One answer as a picture (PNG), to send in a chat: light paper, drawn by a hidden page like the PDF. Nothing goes online.
import { app, type BrowserWindow } from 'electron'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { answerImageHtml, chatPdfSource, imageScale, IMAGE_WIDTH } from '../shared/chatPdf'
import { EXPORT_IMAGE_MAX, IMAGE_HEIGHT_MAX } from '../shared/limits'
import type { ExportResult } from '../shared/types'
import { isObject } from '../shared/validate'
import { cleanFileName, exportFailed, hiddenPage, pickFile } from './exportPdf'
import { computerTexts } from './language'

/** Milliseconds a picture may take: a hidden page that never answers must not stay there for good. */
const PICTURE_WAIT_MS = 20_000

/**
 * Takes a picture of an answer, as tall as it is. One too tall to be read is cut, with a line that says so.
 * ! Through the protocol of the developer tools, attached to this hidden page only: `capturePage` stops at the edge of
 * the window, and the page runs no scripts that could say how tall it is.
 *
 * @param page the hidden page
 * @param file where the page is written
 * @param content the answer as Markdown, not trusted
 * @returns the PNG
 * @throws when the page cannot be drawn
 */
async function answerPicture(page: BrowserWindow, file: string, content: unknown): Promise<Buffer> {
  const cut = computerTexts().computer.save.imageCut
  const tools = page.webContents.debugger
  /** Draws the first `max` characters. @returns how tall the page is */
  const draw = async (max: number): Promise<number> => {
    writeFileSync(file, answerImageHtml(chatPdfSource(content, max, cut)), 'utf8')
    await page.loadFile(file)
    if (!tools.isAttached()) tools.attach()
    // The same picture whatever the screen is: without this a Retina one doubles it.
    await tools.sendCommand('Emulation.setDeviceMetricsOverride', {
      width: IMAGE_WIDTH,
      // ! The page is never shorter than its view: with a taller one a short answer would end in empty paper.
      height: 1,
      deviceScaleFactor: 1,
      mobile: false
    })
    const sizes: unknown = await tools.sendCommand('Page.getLayoutMetrics')
    const height = isObject(sizes) && isObject(sizes.cssContentSize) ? Number(sizes.cssContentSize.height) : 0
    if (!(height > 0)) throw new Error('empty')
    return height
  }
  let max = Math.min(EXPORT_IMAGE_MAX, String(content ?? '').length)
  let height = await draw(max)
  // Many short lines are tall with few characters: less text, until it is readable.
  for (let tries = 0; tries < 5 && height > IMAGE_HEIGHT_MAX; tries += 1) {
    max = Math.floor((max * IMAGE_HEIGHT_MAX * 0.95) / height)
    height = await draw(max)
  }
  const shot: unknown = await tools.sendCommand('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: IMAGE_WIDTH, height, scale: imageScale(height) }
  })
  const picture = Buffer.from(isObject(shot) ? String(shot.data ?? '') : '', 'base64')
  if (!picture.length) throw new Error('empty')
  return picture
}

/**
 * Makes the picture with a hidden page, which is closed whatever happens, also when it never answers.
 *
 * @param content the answer as Markdown, not trusted
 * @returns the PNG
 * @throws when it cannot be drawn in time
 */
async function drawnPicture(content: unknown): Promise<Buffer> {
  const dir = mkdtempSync(join(app.getPath('temp'), 'fioca-png-'))
  const page = hiddenPage(IMAGE_WIDTH)
  let timer: NodeJS.Timeout | undefined
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('late')), PICTURE_WAIT_MS)
  })
  try {
    return await Promise.race([answerPicture(page, join(dir, 'page.html'), content), late])
  } finally {
    clearTimeout(timer)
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
    writeFileSync(file, await drawnPicture(content))
    return { ok: true, path: file }
  } catch {
    await exportFailed(parent, texts.imageFailed)
    return { ok: false }
  }
}
