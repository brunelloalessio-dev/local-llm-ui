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
