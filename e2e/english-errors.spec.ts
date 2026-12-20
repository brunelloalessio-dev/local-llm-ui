// What the computer says when something goes wrong, in English.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('a server that is gone and a copy that is not one are explained in English', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  const refused = await window.evaluate(() => (globalThis as any).lume.importaArchivio({ altro: 1 }))
  expect(refused.errore).toBe('This file is not a Fioca copy.')

  ollama.close()
  await window.locator('#messaggio').fill('Hello')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Ollama is not running at this address.').first()).toBeVisible()
})

test('«Why does it not answer?» under an error says that Ollama is not there', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.getByText('Una lente raccoglie la luce')).toBeVisible()
  ollama.close()
  await window.locator('#messaggio').fill('Hello')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Ollama is not running at this address.').first()).toBeVisible()
  await window.getByRole('button', { name: 'Why does it not answer?' }).click()
  await expect(window.getByText('Ollama (or the server) does not answer: open it, then try again.')).toBeVisible()
})
