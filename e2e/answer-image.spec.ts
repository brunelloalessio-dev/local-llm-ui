// An answer saved as a picture: light paper, as tall as the text, and nothing on screen but the save dialog.
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'

test('an answer becomes a PNG on light paper, as tall as its text', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-image-'))
  const steps = Array.from({ length: 40 }, (_, index) => `${index + 1}. Passo ${index + 1}: mescola piano.`)
  /** Asks, exports the last answer and reads the picture. @param end its last words @returns its size, and the colour of its corner */
  const picture = async (answer: string, name: string, end: string) => {
    const path = join(folder, name)
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
    }, path)
    ollama.replies.push(answer)
    await window.locator('#messaggio').fill('La ricetta?')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.locator('article').last().getByText(end)).toBeVisible()
    await expect(window.getByRole('button', { name: 'Rifai', exact: true })).toBeVisible()
    await window.getByRole('button', { name: 'Altro', exact: true }).last().click()
    await window.getByRole('menuitem', { name: 'Condividi ed esporta' }).click()
    await window.getByRole('menuitem', { name: 'Esporta la risposta come immagine (.png)' }).click()
    await expect.poll(() => bytesOf(path).length).toBeGreaterThan(1000)
    return app.evaluate(({ nativeImage }, file) => {
      const image = nativeImage.createFromPath(file)
      return { ...image.getSize(), corner: [...image.toBitmap().subarray(0, 3)] }
    }, path)
  }
  const short = await picture('# Pesto\n\nBasilico, **pinoli** e olio.', 'short.png', 'e olio.')
  expect(short.width).toBe(1280)
  // No empty paper under a short answer.
  expect(short.height).toBeLessThan(500)
  // Blue, green, red of the light paper.
  expect(short.corner[2]).toBeGreaterThan(240)
  expect(short.corner[0]).toBeGreaterThan(220)
  const long = await picture(`# Pesto\n\n${steps.join('\n')}`, 'long.png', 'Passo 40: mescola piano.')
  expect(long.width).toBe(1280)
  expect(long.height).toBeGreaterThan(short.height + 1500)
  // Very many short lines: the text is cut, and stays wide enough to be read.
  const many = Array.from({ length: 1500 }, (_, index) => `- v${index}`)
  const tall = await picture(`# Voci\n\n${many.join('\n')}`, 'tall.png', 'v1499')
  expect(tall.width).toBeGreaterThan(1000)
  if (process.env.SHOT) console.log(folder)
})

/** The bytes of a file, none while it is not there. */
function bytesOf(path: string): Buffer {
  try {
    return readFileSync(path)
  } catch {
    return Buffer.alloc(0)
  }
}
