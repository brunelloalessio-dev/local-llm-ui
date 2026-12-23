import { app, BrowserWindow, dialog, type PrintToPDFOptions } from 'electron'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { join } from 'path'
import { chatPdfHtml, chatPdfSource } from '../shared/chatPdf'
import { writingHtml } from '../shared/writingPrint'
import { EXPORT_PDF_MAX } from '../shared/limits'
import type { ExportResult } from '../shared/types'
import { cutText, oneLine } from '../shared/validate'
import { computerTexts } from './language'

// An empty header: without it the footer line would print the temporary file's path.
const PDF_OPTIONS: PrintToPDFOptions = {
  printBackground: true,
  pageSize: 'A4',
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate:
    '<div style="font-size:9px;width:100%;text-align:center;color:#57534e;"><span class="pageNumber"></span></div>',
  margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 }
}

/**
 * A file name for an export, cleaned the same way as a Markdown one.
 *
 * @param name the suggested name, usually the chat's title
 * @param fallback used when the name is empty once cleaned
 * @param extension of the file, without the dot
 * @returns the name with its extension
 */
export function cleanFileName(name: unknown, fallback: string, extension: 'pdf' | 'png'): string {
  const clean = oneLine(name, 60)
    .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
    .trim()
  return `${clean || fallback}.${extension}`
}

/**
 * Asks where to save. Cancelled comes back as null.
 *
 * @param parent the window the dialog belongs to
 * @param name the suggested file name
 * @param title the dialog's title
 * @param extension of the file, without the dot
 * @returns the path, with the extension added when it is missing
 */
export async function pickFile(
  parent: BrowserWindow | null,
  name: string,
  title: string,
  extension: 'pdf' | 'png'
): Promise<string | null> {
  const options = { title, defaultPath: name, filters: [{ name: extension.toUpperCase(), extensions: [extension] }] }
  const result = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (result.canceled || !result.filePath) return null
  return result.filePath.toLowerCase().endsWith(`.${extension}`) ? result.filePath : `${result.filePath}.${extension}`
}

/**
 * The page that is printed. It stays hidden, and scripts stay off: the chat is only text and our tags.
 *
 * @param width in pixels
 * @returns the window, not shown
 */
export function hiddenPage(width = 800): BrowserWindow {
  return new BrowserWindow({
    show: false,
    width,
    height: 1100,
    focusable: false,
    skipTaskbar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false }
  })
}

/**
 * Says the file was not written. The reason stays off the screen: it can contain a path.
 *
 * @param parent the window the dialog belongs to
 * @param message the sentence shown
 */
export async function exportFailed(parent: BrowserWindow | null, message: string): Promise<void> {
  const options = { type: 'warning' as const, message }
  if (parent && !parent.isDestroyed()) await dialog.showMessageBox(parent, options)
  else await dialog.showMessageBox(options)
}

/**
 * Prints a page to PDF bytes with a hidden window. Nothing is asked over the network.
 *
 * @param html the whole document
 * @param options how it is printed
 * @returns the PDF
 * @throws when the page cannot be printed, or prints nothing
 */
export async function printedPdf(html: string, options: PrintToPDFOptions): Promise<Buffer> {
  const dir = mkdtempSync(join(app.getPath('temp'), 'fioca-pdf-'))
  let page: BrowserWindow | null = null
  try {
    page = hiddenPage()
    writeFileSync(join(dir, 'page.html'), html, 'utf8')
    await page.loadFile(join(dir, 'page.html'))
    const pdf = await page.webContents.printToPDF(options)
    if (!pdf.length) throw new Error('empty')
    return pdf
  } finally {
    if (page && !page.isDestroyed()) page.destroy()
    rmSync(dir, { recursive: true, force: true })
  }
}

/** Prints the chat. @param content the chat as Markdown @returns the PDF @throws when it cannot be printed */
export const chatPdfBytes = (content: unknown): Promise<Buffer> =>
  printedPdf(chatPdfHtml(chatPdfSource(content, EXPORT_PDF_MAX, computerTexts().computer.save.pdfCut)), PDF_OPTIONS)

/** Prints a text written with Fioca. @param content its Markdown @returns the PDF @throws when it cannot be printed */
const writingPdf = (content: unknown): Promise<Buffer> =>
  printedPdf(writingHtml(cutText(content, EXPORT_PDF_MAX)), {
    printBackground: true,
    pageSize: 'A4',
    preferCSSPageSize: true
  })

/** The file name for a PDF made to be shared. @param name the chat's title @returns the name, ending in `.pdf` */
export function sharedPdfName(name: unknown): string {
  return cleanFileName(name, computerTexts().computer.save.chatFile, 'pdf')
}

/**
 * Saves the chat as a PDF, from the window only. A hidden page is printed; nothing is asked over the network.
 *
 * @param parent the window the dialogs belong to
 * @param defaultName the suggested file name
 * @param content the chat as Markdown, or the text
 * @param writing true for a text written with Fioca, printed like a letter
 * @returns where it was written, or cancelled, or a failure
 */
export async function exportChatPdf(
  parent: BrowserWindow | null,
  defaultName: unknown,
  content: unknown,
  writing = false
): Promise<ExportResult> {
  const texts = computerTexts().computer.save
  const file = await pickFile(
    parent,
    cleanFileName(defaultName, texts.chatFile, 'pdf'),
    writing ? texts.writing : texts.chat,
    'pdf'
  )
  if (!file) return { ok: false, canceled: true }
  try {
    writeFileSync(file, writing ? await writingPdf(content) : await chatPdfBytes(content))
    return { ok: true, path: file }
  } catch {
    await exportFailed(parent, texts.pdfFailed)
    return { ok: false }
  }
}
