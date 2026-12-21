// What the trials with a real model share: the settings, asking and waiting, and pictures and files made up here.
import { writeFileSync } from 'node:fs'
import type { ElectronApplication, Page } from '@playwright/test'
import { PDFDocument } from '@cantoo/pdf-lib'
import { expect } from '../app'

/** The model of every day, or the one named by `MODEL`. */
export const MODEL = process.env.MODEL ?? 'gemma4:26b-a4b-it-qat'

/**
 * Settings that point the copy at the Ollama of this computer.
 *
 * @param more other settings of the trial
 * @param model the model to use
 * @returns the settings to start with
 */
export const realSettings = (more: Record<string, unknown> = {}, model = MODEL) => ({
  ollamaUrl: process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434',
  defaultModel: model,
  model,
  ...more
})

/** A picture or a document to attach. */
export type Attachment = { name: string; mimeType: string; buffer: Buffer }

/** Opens a new chat, which takes the model of the settings: the seeded one belongs to the fake. */
export async function newChat(window: Page): Promise<void> {
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Nuova chat', exact: true }).first().click()
  await expect(window.getByText('Una lente raccoglie la luce')).toHaveCount(0)
}

/** Attaches files from the plus button. @param kind the line of the menu */
export async function attach(window: Page, kind: 'Foto' | 'Documento', files: Attachment[] | string[]): Promise<void> {
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: kind, exact: true }).click()
  await (await chooser).setFiles(files as never)
}

/** The last message of the open chat, as it is saved. */
export type Saved = { content: string; traces?: { name: string; label: string }[]; [field: string]: unknown }

/** @param window the window @returns the last answer of the open chat */
export const lastAnswer = (window: Page): Promise<Saved> =>
  window.evaluate(async () => {
    const state = await (globalThis as any).lume.getState()
    return state.conversations.find((chat: any) => chat.id === state.activeId).messages.at(-1)
  })

/**
 * Sends a message and waits for the whole answer, however long the model takes.
 *
 * @param window the window
 * @param text the message
 * @returns the answer as it is saved
 */
export async function ask(window: Page, text: string): Promise<Saved> {
  await window.locator('#messaggio').fill(text)
  await window.getByRole('button', { name: 'Invia' }).click()
  return finished(window, text)
}

/** Waits for the answer being written. @param text what was asked, for the log @returns the answer */
export async function finished(window: Page, text = ''): Promise<Saved> {
  const stop = window.getByRole('button', { name: 'Interrompi' })
  await stop.waitFor({ timeout: 20_000 }).catch(() => {})
  await expect(stop).toHaveCount(0, { timeout: 600_000 })
  const answer = await lastAnswer(window)
  const steps = (answer.traces ?? []).map((trace) => `${trace.name}: ${trace.label}`).join(' | ')
  console.log(`\n» ${text}\n  [${steps}]\n  ${answer.content.replace(/\n/g, '\n  ').slice(0, 900)}`)
  return answer
}

/** Makes the system's save dialog answer at once with a path. */
export const saveTo = (app: ElectronApplication, path: string) =>
  app.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
  }, path)

/**
 * A picture of a sheet of paper with some lines, drawn in the page.
 *
 * @param window the window that draws
 * @param lines the text, from the top
 * @param size width and height in pixels
 * @returns a PNG
 */
export async function paperPhoto(window: Page, lines: string[], size = { width: 900, height: 1200 }): Promise<Buffer> {
  const data = await window.evaluate(
    ({ lines, width, height }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      const pen = canvas.getContext('2d')!
      pen.fillStyle = '#fbfaf5'
      pen.fillRect(0, 0, width, height)
      pen.fillStyle = '#1b1b1b'
      pen.font = '38px Helvetica, Arial, sans-serif'
      lines.forEach((line, index) => pen.fillText(line, 60, 100 + index * 62))
      return canvas.toDataURL('image/png').split(',')[1]
    },
    { lines, ...size }
  )
  return Buffer.from(data, 'base64')
}

/** Writes a PDF with one page for every list of lines. @param path where @param pages the lines of each page */
export async function writePdf(path: string, pages: string[][]): Promise<void> {
  const pdf = await PDFDocument.create()
  for (const lines of pages) {
    const page = pdf.addPage([595, 842])
    lines.forEach((line, index) => page.drawText(line, { x: 50, y: 770 - index * 26, size: 13 }))
  }
  writeFileSync(path, await pdf.save())
}
